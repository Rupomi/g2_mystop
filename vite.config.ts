import { defineConfig } from 'vite'
import pkg from './package.json' with { type: 'json' }

export default defineConfig({
  base: './',
  // host: true so the phone can load the dev server over Wi-Fi (QR sideload).
  server: { host: true, port: 5186, strictPort: true },
  build: { target: 'es2020' },
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
})
