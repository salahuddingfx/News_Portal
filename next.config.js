/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [360, 420, 640, 768, 1024, 1280, 1536, 1920],
    remotePatterns: [
      { protocol: 'https', hostname: 'i.ytimg.com' },
      { protocol: 'https', hostname: 'focuscoxsbazar.com' },
      // Custom PHP backend (CMS) — admin-uploaded images are served from here.
      { protocol: 'http', hostname: '127.0.0.1', port: '8080' },
      { protocol: 'http', hostname: 'localhost', port: '8080' },
      { protocol: 'https', hostname: 'api.focuscoxsbazar.com' },
      { protocol: 'https', hostname: 'wp.focuscoxsbazar.com' },
    ],
  },
}

module.exports = nextConfig
