import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Playables',
        short_name: 'Playables',
        description: 'Learn-by-playing games for little ones',
        theme_color: '#ffd84d',
        background_color: '#fff8e7',
        display: 'fullscreen',
        orientation: 'any',
        start_url: '/',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
      },
      workbox: {
        // Games are lazy chunks; precache them all so every game works offline.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,mp3,ogg,webp}'],
        // The 3D games' three.js chunk is ~600KB; keep the limit well above it so it's never silently skipped.
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
    }),
  ],
})
