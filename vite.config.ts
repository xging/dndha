import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

const diceRollerRootRedirect: Plugin = {
  name: 'dice-roller-root-redirect',
  configureServer(server) {
    server.middlewares.use((request, response, next) => {
      if (request.url?.split('?')[0] !== '/') {
        next()
        return
      }

      response.statusCode = 302
      response.setHeader('Location', '/src/features/dice-roller/playground.html')
      response.end()
    })
  },
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    ...(mode === 'dice-roller' ? [diceRollerRootRedirect] : []),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
}))
