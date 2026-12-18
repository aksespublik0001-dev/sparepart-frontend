/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/**',
      },
    ],
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60,
  },
  compress: true,

  // ✅ SECURITY HEADERS: Lapisan pertahanan pertama di level aplikasi
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          // 1. HSTS: Paksa HTTPS selama 2 tahun + include subdomains
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          // 2. X-Frame-Options: Cegah clickjacking (hanya boleh di-frame oleh domain sendiri)
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          // 3. X-Content-Type-Options: Cegah browser menebak MIME type (mencegah XSS via upload)
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          // 4. Referrer-Policy: Batasi info referrer saat navigasi ke external site
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          // 5. Permissions-Policy: Matikan fitur browser berisiko (kamera, mic, geolocation)
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=(self)',
          },
          // 6. CSP: Content Security Policy - batasi sumber script/style/img/font
          // ⚠️ 'unsafe-inline' & 'unsafe-eval' masih perlu untuk Next.js/Turbopack
          // Di production strict, idealnya hapus ini setelah refactor besar
          {
            key: 'Content-Security-Policy',
            value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://res.cloudinary.com blob:; font-src 'self' data:; connect-src 'self' https://res.cloudinary.com;",
          },
        ],
      },
    ];
  },
};

export default nextConfig;