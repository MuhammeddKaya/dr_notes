import { copyFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    react(),
    {
      // Statik barındırmada doğrudan açılan adresler (ör. /tekrar) de uygulamayı yüklesin.
      name: 'spa-404',
      apply: 'build',
      closeBundle() { copyFileSync('dist/index.html', 'dist/404.html') },
    },
  ],
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
})
