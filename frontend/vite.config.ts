import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from "path"
import tailwindcss from "@tailwindcss/vite"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Avoid clash with other apps on 3000 / default Vite 5173
    port: 3001,
    strictPort: true,
    proxy: {
      // Keep protected media requests same-origin in the browser. The API still
      // performs JWT, role, paid-enrollment, and program ownership checks.
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true,
      },
    },
  },
  preview: {
    port: 3001,
    strictPort: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
