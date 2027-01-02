import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Vite config - React plugin and a dedicated dev port for EpuyenSim.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    strictPort: true,
  },
})
