import { copyFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

let cikti = 'dist'
export default defineConfig({
  plugins: [
    react(),
    {
      // Statik barındırmada doğrudan açılan adresler (ör. /tekrar) de uygulamayı yüklesin.
      name: 'spa-404',
      apply: 'build',
      configResolved(a) { cikti = a.build.outDir },
      closeBundle() { copyFileSync(`${cikti}/index.html`, `${cikti}/404.html`) },
    },
  ],
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
})
