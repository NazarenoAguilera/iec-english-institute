import type { NextConfig } from "next";
import { env } from "./src/env";
import { securityHeaders } from "./src/lib/securityHeaders";
import { TRACE_EXCLUDES_BY_ROUTE } from "./src/lib/traceExcludes";

const nextConfig: NextConfig = {
  // No anunciar con qué framework está hecho el sitio.
  poweredByHeader: false,
  // Archivos que no se empaquetan en las funciones de Vercel (ver src/lib/traceExcludes.ts).
  outputFileTracingExcludes: TRACE_EXCLUDES_BY_ROUTE,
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
