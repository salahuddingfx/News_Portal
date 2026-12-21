import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The admin panel is deployed to its own subdomain (admin.focuscoxsbazar.com)
// and calls the API at VITE_API_URL (cross-origin, Bearer token + CORS).
// Local dev/preview proxy /api → the PHP backend, so no CORS locally.
const apiTarget = 'http://127.0.0.1:8080'

export default defineConfig({
  plugins: [react()],
  base: '/',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: apiTarget, changeOrigin: true },
      '/uploads': { target: apiTarget, changeOrigin: true },
    },
  },
  preview: {
    port: 4173,
    proxy: {
      '/api': { target: apiTarget, changeOrigin: true },
      '/uploads': { target: apiTarget, changeOrigin: true },
    },
  },
})
