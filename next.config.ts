import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Image optimization configuration
  images: {
    remotePatterns: [
      {
        // Clerk user avatar images
        protocol: "https",
        hostname: "img.clerk.com",
      },
      {
        // Clerk fallback avatar images
        protocol: "https",
        hostname: "images.clerk.dev",
      },
    ],
  },

  // Vercel Hobby Tier compatible settings
  // Serverless functions are auto-configured by Vercel — no custom runtime config needed
  // Default function timeout on Hobby is 10s, max bundle size 250KB compressed
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
