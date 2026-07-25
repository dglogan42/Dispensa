import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { dispensaSummarizeApi } from './server/summarizePlugin.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), dispensaSummarizeApi()],
  optimizeDeps: {
    exclude: ['pdfjs-dist'],
  },
  worker: {
    format: 'es',
  },
})
