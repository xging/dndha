import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

function createRootRedirect(name: string, target: string): Plugin {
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
  plugins: [
    react(),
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
