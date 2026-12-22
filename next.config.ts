import type { NextConfig } from "next";

import { resolveAnalyticsConfig } from "./src/lib/analytics";
import { securityHeaders } from "./src/lib/security-headers";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders({
          isDevelopment: process.env.NODE_ENV !== "production",
          analytics: resolveAnalyticsConfig(process.env).enabled,
        }),
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/projects/:slug.md",
        destination: "/projects/:slug/markdown",
      },
    ];
  },
};

export default nextConfig;
