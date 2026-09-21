import { describe, expect, it } from "vitest";
import picomatch from "next/dist/compiled/picomatch";
import { TRACE_EXCLUDES, TRACE_EXCLUDES_BY_ROUTE } from "@/lib/traceExcludes";

// Next.js compara así (con rutas de Linux, como en Vercel): raíz del proyecto + patrón.
const ROOT = "/vercel/path0";
const isExcluded = picomatch(
  TRACE_EXCLUDES.map((pattern) => `${ROOT}/${pattern}`),
  { dot: true, contains: true },
);
const excluded = (file: string) => isExcluded(`${ROOT}/${file}`);

describe("trace excludes", () => {
  it("leave out the WebAssembly variants Prisma never loads on Node", () => {
    expect(excluded("node_modules/@prisma/client/runtime/query_engine_bg.postgresql.wasm-base64.js")).toBe(true);
    expect(excluded("node_modules/@prisma/client/runtime/query_engine_bg.mysql.wasm-base64.mjs")).toBe(true);
    expect(excluded("node_modules/@prisma/client/runtime/query_compiler_bg.sqlite.wasm-base64.js")).toBe(true);
    expect(excluded("node_modules/.prisma/client/query_engine_bg.wasm")).toBe(true);
  });

  it("never touch what the app needs to talk to the database", () => {
    expect(excluded("node_modules/.prisma/client/libquery_engine-rhel-openssl-3.0.x.so.node")).toBe(false);
    expect(excluded("node_modules/.prisma/client/query_engine-windows.dll.node")).toBe(false);
    expect(excluded("node_modules/.prisma/client/index.js")).toBe(false);
    expect(excluded("node_modules/.prisma/client/schema.prisma")).toBe(false);
    expect(excluded("node_modules/@prisma/client/runtime/library.js")).toBe(false);
    expect(excluded("node_modules/@prisma/client/index.js")).toBe(false);
    expect(excluded("node_modules/@prisma/client/package.json")).toBe(false);
  });

  it("apply to every route, including the auth proxy that Next names without a leading slash", () => {
    const routeMatches = picomatch(Object.keys(TRACE_EXCLUDES_BY_ROUTE)[0], { dot: true, contains: true });
    for (const route of ["/lobby", "/lobby/grupos/[groupId]/notas", "/api/cron/daily", "middleware"]) {
      expect(routeMatches(route), route).toBe(true);
    }
  });
});
