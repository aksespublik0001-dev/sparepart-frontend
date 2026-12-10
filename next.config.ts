import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },

  // ✅ Dihapus: cacheComponents & partialPrefetching
  // (biar Next.js pakai mode normal — halaman 'use client' render di browser,
  //  tidak dipaksa prerender saat build)

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;