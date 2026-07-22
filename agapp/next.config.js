const withPWA = require('next-pwa')({
  dest: 'public',
  register: true,
  skipWaiting: false, // управляем обновлением вручную через UpdatePrompt
  disable: process.env.NODE_ENV === 'development',
  fallbacks: { document: '/offline' },
  runtimeCaching: [
    {
      urlPattern: /^https:\/\/.*\.supabase\.co\/storage\/v1\/object\/sign\/.*/,
      handler: 'CacheFirst',
      options: {
        cacheName: 'amigeek-page-images',
        expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
      },
    },
    {
      urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/,
      handler: 'CacheFirst',
      options: { cacheName: 'google-fonts' },
    },
  ],
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'standalone', // нужно для лёгкого Docker-образа (см. Dockerfile)
  // КРИТИЧНО для Docker/VPS: без этого Next.js не включает нативный бинарник Sharp
  // в standalone-сборку — загрузка изображений молча падает в проде, хотя может
  // работать в `npm run dev` локально (там node_modules полный, а не трассированный).
  serverExternalPackages: ['sharp'],
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '**.supabase.co' }],
  },
};

module.exports = withPWA(nextConfig);
