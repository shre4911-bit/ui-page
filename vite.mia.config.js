import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  root: resolve('mia'),
  base: '/ui-page/mia/',
  plugins: [react()],
  build: {
    outDir: resolve('dist-mia'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        home: resolve('mia/index.html'),
        manage: resolve('mia/manage.html'),
      },
    },
  },
})
