// Backend base URL is driven by CMS_API_URL (e.g. https://api.example.com/api).
// Its origin is added to next/image remotePatterns at build time.
const cmsApiUrl = process.env.CMS_API_URL || 'https://api.focuscoxsbazar.com/api'

let cmsPattern = null
try {
  const cms = new URL(cmsApiUrl)
  cmsPattern = {
    protocol: cms.protocol.replace(':', ''),
    hostname: cms.hostname,
    ...(cms.port ? { port: cms.port } : {}),
  }
} catch {
  // invalid/empty URL — ignore
}

const remotePatterns = [
  { protocol: 'https', hostname: 'i.ytimg.com' },
  { protocol: 'https', hostname: 'focuscoxsbazar.com' },
  // Custom PHP backend (CMS) — admin-uploaded images are served from its base URL.
  cmsPattern,
  { protocol: 'http', hostname: '127.0.0.1', port: '8080' },
  { protocol: 'http', hostname: 'localhost', port: '8080' },
  { protocol: 'https', hostname: 'api.focuscoxsbazar.com' },
  { protocol: 'https', hostname: 'wp.focuscoxsbazar.com' },
].filter(Boolean)

const seen = new Set()
const uniquePatterns = remotePatterns.filter((p) => {
  const key = `${p.protocol}|${p.hostname}|${p.port || ''}`
  if (seen.has(key)) return false
  seen.add(key)
  return true
})

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  poweredByHeader: false,
  // Self-contained build for shared hosting / cPanel (Node.js app):
  // `.next/standalone` contains server.js + the minimal node_modules.
  output: 'standalone',
  // Security headers for every route (deployment hardening).
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
        ],
      },
    ]
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [360, 420, 640, 768, 1024, 1280, 1536, 1920],
    remotePatterns: uniquePatterns,
  },
}

module.exports = nextConfig
