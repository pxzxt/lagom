import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['apple-touch-icon.png', 'icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'Lagom — learn languages',
        short_name: 'Lagom',
        description: 'Learn to read and write Swedish, Russian, French, Italian, Spanish or Chinese, offline.',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#E8EAE3',
        theme_color: '#8A2F23',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // the app itself is saved on install; voice clips are saved per language in the background
        // fonts: modern woff2 only, and only the latin and cyrillic subsets the three languages use
        globPatterns: ['**/*.{js,css,html,png,woff2,json,svg,webp}'],
        globIgnores: ['audio/**', 'strokes/**', '**/*-vietnamese-*', '**/*-latin-ext-*', '**/*-cyrillic-ext-*', '**/*-greek-*'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: 'index.html',
        runtimeCaching: [{
          urlPattern: ({ url }) => url.hostname.endsWith('wikimedia.org'),
          handler: 'CacheFirst',
          options: { cacheName: 'lagom-paintings', expiration: { maxEntries: 400 }, cacheableResponse: { statuses: [0, 200] } },
        }, {
          urlPattern: ({ url }) => url.pathname.includes('/strokes/'),
          handler: 'CacheFirst',
          options: { cacheName: 'lagom-strokes', cacheableResponse: { statuses: [0, 200] } },
        }, {
          urlPattern: ({ url }) => url.pathname.includes('/audio/'),
          handler: 'CacheFirst',
          options: { cacheName: 'lagom-audio', rangeRequests: true, cacheableResponse: { statuses: [0, 200] } },
        }],
      },
    }),
  ],
});
