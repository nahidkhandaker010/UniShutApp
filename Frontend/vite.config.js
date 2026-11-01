import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  resolve: { preserveSymlinks: true },
  server: {
    port: 5173,
    strictPort: true,
    host: true,
    proxy: {
      // Forward API calls to the Spring Boot backend so the
      // frontend and backend stay connected during development.
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
})

