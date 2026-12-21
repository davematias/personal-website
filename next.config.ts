import type { NextConfig } from "next";

import { securityHeaders } from "./src/lib/security-headers";

const nextConfig: NextConfig = {
  output: "standalone",
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders({ isDevelopment: process.env.NODE_ENV !== "production" }),
      },
    ];
  },
};

export default nextConfig;
