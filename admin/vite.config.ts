import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Builds straight into the PHP backend's web root, so the panel lives at
// https://<api-host>/admin/ and calls the API same-origin (no CORS needed).
export default defineConfig({
  plugins: [react()],
  base: '/admin/',
  build: {
    outDir: '../backend/public/admin',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://127.0.0.1:8080', changeOrigin: true },
    },
  },
})
