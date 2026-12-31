import { execFile } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

const createRootRedirect = (name: string, target: string): Plugin => {
  return {
    name,
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (request.url?.split('?')[0] !== '/') {
          next()
          return
        }

        response.statusCode = 302
        response.setHeader('Location', target)
        response.end()
      })
    },
  }
}

/** Converts PNG/JPG files to WebP as soon as they land in public/assets. */
const webpAssets = (): Plugin => {
  return {
    name: 'webp-assets',
    apply: 'serve',
    configureServer(server) {
      if (process.env.VITEST) return

      const assetsDir = path.resolve(server.config.publicDir, 'assets')
      let timer: NodeJS.Timeout | undefined
      let running = false

      const convert = () => {
        // Wait for the copy to finish, and never run two conversions at once.
        clearTimeout(timer)
        timer = setTimeout(() => {
          if (running) {
            convert()
            return
          }
          running = true
          execFile(
            process.execPath,
            ['scripts/convert-assets-to-webp.mjs'],
            { cwd: server.config.root },
            (error, stdout, stderr) => {
              running = false
              if (stdout.trim()) server.config.logger.info(stdout.trim())
              if (error) server.config.logger.error(stderr.trim() || error.message)
            },
          )
        }, 500)
      }

      server.watcher.on('add', (file) => {
        const inAssets = path.resolve(file).startsWith(assetsDir + path.sep)
        if (inAssets && /\.(png|jpe?g)$/i.test(file)) convert()
      })
      convert()
    },
  }
}

const diceRollerRootRedirect = createRootRedirect(
  'dice-roller-root-redirect',
  '/src/features/dice-roller/playground.html',
)

const characterSheetRootRedirect = createRootRedirect(
  'character-sheet-root-redirect',
  '/src/features/character-sheet/playground.html',
)

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  resolve: {
    alias: {
      '@/design-system': fileURLToPath(new URL('./src/shared/ui/index.ts', import.meta.url)),
    },
  },
  plugins: [
    react(),
    webpAssets(),
    ...(mode === 'dice-roller' || mode === 'dice-roller-https' ? [diceRollerRootRedirect] : []),
    ...(mode === 'character-sheet' || mode === 'character-sheet-https'
      ? [characterSheetRootRedirect]
      : []),
    ...(mode.endsWith('-https') ? [basicSsl()] : []),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
}))
