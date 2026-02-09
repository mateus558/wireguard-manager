import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  async rewrites() {
    const apiUrl = process.env.API_URL || (process.env.NODE_ENV === "production" ? "http://backend:8000" : "http://localhost:8000");
    console.log(`[Next.js] Rewriting /api to ${apiUrl}`);

    return [
      {
        source: "/api/:path*",
        destination: `${apiUrl}/api/v1/:path*`, // Proxy to Backend
      },
    ];
  },
};

export default nextConfig;
