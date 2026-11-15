import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  build: {
    // three.js + the Rapier physics WASM are big by nature; zone scenes are already lazy-loaded.
    chunkSizeWarningLimit: 2500,
  },
})
