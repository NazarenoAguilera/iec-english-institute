/**
 * Archivos que Next.js NO debe empaquetar en las funciones de Vercel.
 *
 * Prisma trae, junto al motor nativo que usamos, decenas de MB de variantes en
 * WebAssembly para otras bases de datos y para entornos edge (`query_engine_bg.*`
 * y `query_compiler_bg.*`). La app corre en Node con el motor nativo, así que
 * nunca las carga. Cada despliegue de Vercel guarda una copia de sus funciones y
 * el espacio del plan es limitado: sin esta exclusión cada despliegue pesa unas
 * tres veces más.
 *
 * Los patrones se resuelven desde la raíz del proyecto. NO excluir el motor
 * nativo (`libquery_engine-*`), `runtime/library.js` ni `.prisma/client/index.js`:
 * sin ellos la app no puede hablar con la base de datos. Si se actualiza Prisma,
 * volver a correr `npm run measure:functions` y probar la app compilada.
 */
export const TRACE_EXCLUDES = [
  "node_modules/@prisma/client/runtime/query_engine_bg.*",
  "node_modules/@prisma/client/runtime/query_compiler_bg.*",
  "node_modules/.prisma/client/query_engine_bg.*",
];

/** La clave "**" alcanza a todas las rutas, incluido el proxy de autenticación (que también usa Prisma). */
export const TRACE_EXCLUDES_BY_ROUTE = { "**": TRACE_EXCLUDES };
