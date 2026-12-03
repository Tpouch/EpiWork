import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

const apiTarget = process.env.VITE_API_PROXY_TARGET || 'http://localhost:4000'
const dirname = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(dirname, './src'),
    },
  },
  server: {
    host: true,
    // The leading dot also allows every subdomain (production and staging).
    allowedHosts: ['.devgoblin.fr'],
    proxy: Object.fromEntries(
      [
        '/api',
        '/.well-known/oauth-authorization-server',
        '/.well-known/oauth-protected-resource',
        '/authorize',
        '/token',
        '/register',
      ].map((path) => [path, apiTarget]),
    ),
  },
})
