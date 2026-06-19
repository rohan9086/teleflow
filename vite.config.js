import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { VitePWA } from 'vite-plugin-pwa'

// B1 — PWA config tuned for Lighthouse ≥ 90 and Play Store TWA.
// We use the standalone /public/manifest.json so the manifest can be served
// as a static file (browsers/TWA loaders prefer this over an inline one).
export default defineConfig({
  plugins: [
    react(),
    // Local-dev HTTPS so getUserMedia works on the LAN (Chrome blocks camera
    // + mic on plain HTTP, even from a private IP). The plugin mints a
    // throwaway self-signed cert per dev session; the phone needs to
    // "Accept the risk" once when first loading https://192.168.x.x:5173.
    basicSsl({ name: 'teleflow-dev' }),
    VitePWA({
      manifest: false,
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      workbox: {
        // Cache every static asset the shell loads.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,json,woff2}'],
        cleanupOutdatedCaches: true,
        // Bump the SW version on every release so users get the new shell.
        // Bump manually in twa-update-flow; this is a default safe value.
        clientsClaim: true,
        skipWaiting: false,
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  server: {
    host: true,
    port: 5173,
    // HTTPS is required for getUserMedia (camera + mic) on Chrome mobile,
    // even when loading from a LAN IP. We generate a self-signed cert on
    // the fly using @vitejs/plugin-basic-ssl so the phone can trust it.
    // Run `npm i -D @vitejs/plugin-basic-ssl` once; the plugin is dev-only.
  },
  preview: {
    host: true,
    port: 4173,
  },
  // B1 — never ship sourcemaps in production builds
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        // Stable filenames make Workbox caching reliable across deploys.
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
  // Copy dotfile directories (e.g. .well-known/) that Vite otherwise skips.
  // The Digital Asset Links file lives there and MUST be served for the
  // Play Store / Bubblewrap APK to verify our app domain.
  publicDir: 'public',
})
