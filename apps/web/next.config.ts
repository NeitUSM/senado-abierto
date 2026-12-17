import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@politicos/database", "@politicos/types"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "www.senado.cl",
      },
      {
        protocol: "https",
        hostname: "www.bcn.cl",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
