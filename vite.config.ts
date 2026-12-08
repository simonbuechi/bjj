import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: [
        'logo.webp',
        'favicon.ico',
        'favicon-96x96.png',
        'apple-touch-icon.png',
        'web-app-manifest-192x192.png',
        'web-app-manifest-512x512.png',
      ],
      workbox: {
        globIgnores: ['**/data/**'],
        runtimeCaching: [
          {
            urlPattern: /\/data\/library_clips\.json$/,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'bjj-library-catalog',
              expiration: {
                maxEntries: 2,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
            },
          },
          {
            urlPattern: /\/data\/clip_chunks\/\d+\.json$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'bjj-clip-chunks',
              expiration: {
                maxEntries: 25,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
            },
          },
        ],
      },
      manifest: {
        id: 'bjj',
        name: 'BJJ Amigo',
        short_name: 'BJJ Amigo',
        description: 'A journal and technique tracker for Brazilian Jiu-Jitsu.',
        theme_color: '#ffffff',
        background_color: '#a02197',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        lang: 'en-US',
        dir: 'ltr',
        categories: ['sports', 'health', 'fitness'],
        icons: [
          {
            src: 'web-app-manifest-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'web-app-manifest-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'web-app-manifest-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'web-app-manifest-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
  base: '/',
})
