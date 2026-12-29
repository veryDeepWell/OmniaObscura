import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: { license: { fileName: 'licenses.md' } },
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } }
})
