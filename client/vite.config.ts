import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// In dev, /api and /uploads are proxied to the Express server.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
      '/uploads': 'http://localhost:3000',
    },
  },
})
