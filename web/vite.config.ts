/// <reference types="vitest/config" />
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  base: './',
  build: {
    outDir: 'build',
    emptyOutDir: true,
  },
  server: {
    // Paketlenmiş ../locales/en.json önizlemede de okunabilsin
    fs: { allow: ['..'] },
  },
  test: {
    environment: 'happy-dom',
  },
})
