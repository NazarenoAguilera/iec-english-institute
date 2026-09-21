import type { NextConfig } from "next";
import { env } from "./src/env";
import { securityHeaders } from "./src/lib/securityHeaders";

const nextConfig: NextConfig = {
  // No anunciar con qué framework está hecho el sitio.
  poweredByHeader: false,
  experimental: {
    serverActions: {
      bodySizeLimit: "20mb",
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders({
          isProduction: process.env.NODE_ENV === "production",
          storageOrigin: new URL(env.SUPABASE_URL).origin,
        }),
      },
    ];
  },
};

export default nextConfig;
