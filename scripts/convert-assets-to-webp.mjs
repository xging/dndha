// Converts raster assets under public/assets/dice-fields, dice-box/themes,
// and the legacy duplicate public/assets/themes from PNG/JPG to WebP and
// removes the originals, so the project ships WebP everywhere (web + APK).
//
// Usage: npm run assets:webp [-- --keep-originals]
//   --keep-originals   keep PNG/JPG sources next to the generated WebP files
//
// Normal maps are encoded losslessly (quality loss would corrupt lighting);
// diffuse/specular textures and table backgrounds use quality 85.
// theme.config.json references are rewritten to the .webp filenames.
import { readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const keepOriginals = process.argv.includes('--keep-originals')
const assetsRoot = fileURLToPath(new URL('../public/assets/', import.meta.url))
const targetDirs = [
  path.join(assetsRoot, 'dice-fields'),
  path.join(assetsRoot, 'dice-box', 'themes'),
  path.join(assetsRoot, 'themes'),
]
const rasterPattern = /\.(png|jpe?g)$/i

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) files.push(...(await walk(fullPath)))
    else if (entry.isFile()) files.push(fullPath)
  }
  return files
}

function webpOptions(filePath) {
  const base = path.basename(filePath).toLowerCase()
  if (base.includes('normal')) return { lossless: true }
  return { quality: 85, alphaQuality: 90, effort: 6 }
}

function replaceRasterExtension(value) {
  return value.replace(/\.(png|jpe?g)$/i, '.webp')
}

async function updateThemeConfig(configPath, convertedByDir) {
  const raw = await readFile(configPath, 'utf8')
  const config = JSON.parse(raw)
  const dir = path.dirname(configPath)
  const converted = convertedByDir.get(dir)

  const visit = (node) => {
    if (typeof node === 'string') {
      const base = path.basename(node)
      return converted?.has(base) ? replaceRasterExtension(node) : node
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

let beforeBytes = 0
let afterBytes = 0
let convertedCount = 0
const convertedByDir = new Map()

for (const dir of targetDirs) {
  const files = await walk(dir)
  for (const file of files) {
    if (!rasterPattern.test(file)) continue

    const output = file.replace(/\.(png|jpe?g)$/i, '.webp')
    const inputStat = await stat(file)
    await sharp(file).webp(webpOptions(file)).toFile(output)
    const outputStat = await stat(output)

    beforeBytes += inputStat.size
    afterBytes += outputStat.size
    convertedCount += 1

    const dirOfFile = path.dirname(file)
    if (!convertedByDir.has(dirOfFile)) convertedByDir.set(dirOfFile, new Set())
    convertedByDir.get(dirOfFile).add(path.basename(file))

    console.log(
      `${path.relative(assetsRoot, output)}  ${(inputStat.size / 1024).toFixed(0)} KiB -> ${(outputStat.size / 1024).toFixed(0)} KiB`,
    )

    if (!keepOriginals) await rm(file)
  }
}

for (const dir of convertedByDir.keys()) {
  const configPath = path.join(dir, 'theme.config.json')
  try {
    await updateThemeConfig(configPath, convertedByDir)
  } catch {
    // Not every asset folder has a theme.config.json (e.g. dice-fields).
  }
}

const saved = beforeBytes - afterBytes
console.log(
  `\nConverted ${convertedCount} files: ${(beforeBytes / 1024 / 1024).toFixed(2)} MiB -> ${(afterBytes / 1024 / 1024).toFixed(2)} MiB (saved ${(saved / 1024 / 1024).toFixed(2)} MiB)`,
)
if (keepOriginals) console.log('Original PNG/JPG files kept (--keep-originals).')
