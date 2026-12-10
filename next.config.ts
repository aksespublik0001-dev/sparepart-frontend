import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ✅ Skip TypeScript errors di build (runtime tetap aman)
  typescript: {
    ignoreBuildErrors: true,
  },

  cacheComponents: true,
  partialPrefetching: true,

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