import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// B1 — PWA config tuned for Lighthouse ≥ 90 and Play Store TWA.
// We use the standalone /public/manifest.json so the manifest can be served
// as a static file (browsers/TWA loaders prefer this over an inline one).
export default defineConfig({
  plugins: [
    react(),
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
