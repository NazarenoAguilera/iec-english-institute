/**
 * Mide cuánto pesan las funciones de la app después de `next build`, para saber
 * cuánto espacio va a ocupar cada despliegue en Vercel.
 *
 *   npm run build && npm run measure:functions
 *
 * Next.js, cuando compila en Windows, no aplica las exclusiones de
 * `src/lib/traceExcludes.ts` (compara rutas con barras invertidas). En Vercel
 * (Linux) sí. Por eso este script las aplica con las reglas de Linux y muestra
 * el resultado esperado allá. El motor nativo de Windows no cuenta: no existe
 * en Vercel, que agrega el suyo (unos 17 MB).
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import picomatch from "next/dist/compiled/picomatch";
import { TRACE_EXCLUDES } from "../src/lib/traceExcludes";

const project = process.cwd();
const serverDir = join(project, ".next", "server");
const posix = (p: string) => p.split("\\").join("/");
const FAKE_ROOT = "/vercel/path0";
const isExcluded = picomatch(
  TRACE_EXCLUDES.map((pattern) => `${FAKE_ROOT}/${pattern}`),
  { dot: true, contains: true },
);

function findTraces(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return findTraces(full);
    return entry.name.endsWith(".nft.json") ? [full] : [];
  });
}

let traces: string[];
try {
  traces = findTraces(serverDir);
} catch {
  console.error("No encuentro .next/server: corré `npm run build` primero.");
  process.exit(1);
}

const before = new Map<string, number>();
const after = new Map<string, number>();
let heaviest = { route: "", size: 0 };

for (const trace of traces) {
  const files: string[] = JSON.parse(readFileSync(trace, "utf8")).files ?? [];
  let routeSize = 0;
  for (const file of files) {
    const absolute = resolve(dirname(trace), file);
    let size: number;
    try {
      const stats = statSync(absolute);
      if (!stats.isFile()) continue;
      size = stats.size;
    } catch {
      continue;
    }
    if (/query_engine-windows|\.dll\.node/.test(posix(absolute))) continue;
    before.set(absolute, size);
    if (isExcluded(`${FAKE_ROOT}/${posix(relative(project, absolute))}`)) continue;
    after.set(absolute, size);
    routeSize += size;
  }
  if (routeSize > heaviest.size) heaviest = { route: posix(relative(serverDir, trace)), size: routeSize };
}

const mb = (bytes: number) => `${(bytes / 1048576).toFixed(1)} MB`;
const total = (m: Map<string, number>) => [...m.values()].reduce((a, b) => a + b, 0);

console.log(`Rutas con trazado: ${traces.length}`);
console.log(`Sin exclusiones : ${mb(total(before))}`);
console.log(`Con exclusiones : ${mb(total(after))}  (${Math.round((1 - total(after) / total(before)) * 100)}% menos)`);
console.log(`Función más pesada: ${heaviest.route} (${mb(heaviest.size)})`);
console.log("En Vercel se suma el motor nativo de Prisma (unos 17 MB por función).");
