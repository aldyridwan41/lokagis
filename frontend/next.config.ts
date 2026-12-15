import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    const configuredApiOrigin = process.env.API_INTERNAL_URL?.trim().replace(/\/+$/, "");
    // Pada Vercel Services, routing /api ditangani platform. Di production tanpa
    // API_INTERNAL_URL, jangan pernah fallback ke localhost.
    const apiOrigin =
      configuredApiOrigin ||
      (process.env.NODE_ENV === "production" ? "" : "http://localhost:4000");

    if (!apiOrigin) {
      return [];
    }

    return [
      {
        source: "/api/:path*",
        destination: `${apiOrigin}/:path*`,
      },
    ];
  },
};

export default nextConfig;
