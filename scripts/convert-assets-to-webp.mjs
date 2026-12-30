// Converts every PNG/JPG under public/assets to WebP, so the project ships WebP
// everywhere (web + APK). Runs automatically before `npm run build` and, through
// the Vite plugin in vite.config.ts, while a dev server is running.
//
// Manual usage: npm run assets:webp
//
// Originals are moved to assets-originals/ (git-ignored), never deleted.
// Normal maps are encoded losslessly (quality loss would corrupt lighting);
// everything else uses quality 85.
// theme.config.json references are rewritten to the .webp filenames.
// Exits with an error if src/ still references a PNG/JPG from /assets.
import { access, mkdir, readdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const projectRoot = fileURLToPath(new URL('../', import.meta.url))
const assetsRoot = path.join(projectRoot, 'public', 'assets')
const originalsRoot = path.join(projectRoot, 'assets-originals')
const rasterPattern = /\.(png|jpe?g)$/i

const walk = async (dir) => {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) files.push(...(await walk(fullPath)))
    else if (entry.isFile()) files.push(fullPath)
  }
  return files
}

const exists = async (filePath) => {
  try {
    await access(filePath)
    return true
  } catch {
    return false
  }
}

const webpOptions = (filePath) => {
  const base = path.basename(filePath).toLowerCase()
  if (base.includes('normal')) return { lossless: true }
  return { quality: 85, alphaQuality: 90, effort: 6 }
}

const toWebpName = (value) => {
  return value.replace(rasterPattern, '.webp')
}

const moveToOriginals = async (file) => {
  const relative = path.relative(assetsRoot, file)
  let target = path.join(originalsRoot, relative)
  if (await exists(target)) {
    const { dir, name, ext } = path.parse(target)
    target = path.join(dir, `${name}-${Date.now()}${ext}`)
  }
  await mkdir(path.dirname(target), { recursive: true })
  try {
    await rename(file, target)
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
  return target
}

const updateThemeConfig = async (configPath, converted) => {
  const config = JSON.parse(await readFile(configPath, 'utf8'))

  const visit = (node) => {
    if (typeof node === 'string') {
      return converted.has(path.basename(node)) ? toWebpName(node) : node
    }
    if (Array.isArray(node)) return node.map(visit)
    if (node && typeof node === 'object') {
      return Object.fromEntries(Object.entries(node).map(([key, value]) => [key, visit(value)]))
    }
    return node
  }

  const updated = visit(config)
  if (JSON.stringify(updated) !== JSON.stringify(config)) {
    await writeFile(configPath, `${JSON.stringify(updated, null, '\t')}\n`, 'utf8')
    console.log(`updated ${path.relative(assetsRoot, configPath)}`)
  }
}

const convertedByDir = new Map()

for (const file of await walk(assetsRoot)) {
  if (!rasterPattern.test(file)) continue

  const output = toWebpName(file)
  // Moving first claims the file: several dev servers may react to the same image.
  const original = await moveToOriginals(file)
  if (!original) continue

  const before = (await stat(original)).size
  let encoded
  try {
    encoded = await sharp(await readFile(original)).rotate().webp(webpOptions(file)).toBuffer()
    await writeFile(output, encoded)
  } catch (error) {
    await rename(original, file)
    throw new Error(`[webp] cannot convert ${path.relative(assetsRoot, file)}: ${error.message}`)
  }

  const dir = path.dirname(file)
  if (!convertedByDir.has(dir)) convertedByDir.set(dir, new Set())
  convertedByDir.get(dir).add(path.basename(file))

  console.log(
    `[webp] ${path.relative(assetsRoot, output)}  ${(before / 1024).toFixed(0)} KiB -> ${(encoded.length / 1024).toFixed(0)} KiB`,
  )
}

for (const [dir, converted] of convertedByDir) {
  const configPath = path.join(dir, 'theme.config.json')
  if (await exists(configPath)) await updateThemeConfig(configPath, converted)
}

const staleReference = /\/?assets\/[^'"`\s)]+\.(?:png|jpe?g)\b/gi
for (const file of await walk(path.join(projectRoot, 'src'))) {
  if (!/\.(tsx?|css|html|json)$/.test(file)) continue
  for (const [reference] of (await readFile(file, 'utf8')).matchAll(staleReference)) {
    // Imports of files that really live in src/assets are bundled by Vite and stay valid.
    if (await exists(path.join(projectRoot, 'src', reference))) continue
    console.error(`[webp] ${path.relative(projectRoot, file)}: replace ${reference} with ${toWebpName(reference)}`)
    process.exitCode = 1
  }
}
