import type { ReactNode } from "react";

/**
 * Piezas para los esqueletos de carga.
 *
 * Hasta ahora había un solo esqueleto para todo el lobby, con forma de tarjetas de estadística, así
 * que en Contenido o en una grilla de notas mostraba una silueta que no se parecía a lo que venía
 * después: la página "saltaba" al llegar. Cada pantalla tiene ahora el suyo, con su misma forma, y
 * el cambio deja de notarse.
 */
export function SkeletonPage({ children }: { children: ReactNode }) {
  return (
    <div className="animate-pulse" role="status" aria-live="polite">
      <span className="sr-only">Cargando…</span>
      {children}
    </div>
  );
}

const BLOCK = "rounded bg-slate-200";

/** Encabezado de página: título y bajada. */
export function SkeletonHeader({ withActions = false }: { withActions?: boolean }) {
  return (
    <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
      <div className="space-y-3">
        <div className={`h-9 w-56 max-w-full ${BLOCK}`} />
        <div className={`h-4 w-80 max-w-full ${BLOCK} opacity-70`} />
      </div>
      {withActions && <div className={`h-9 w-32 ${BLOCK}`} />}
    </div>
  );
}

/** Grilla de tarjetas, con la misma forma que las de verdad. */
export function SkeletonCards({
  count = 6,
  height = "h-40",
  columns = "sm:grid-cols-2 lg:grid-cols-3",
}: {
  count?: number;
  height?: string;
  columns?: string;
}) {
  return (
    <div className={`grid grid-cols-1 gap-4 ${columns}`}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`${height} rounded-2xl border border-slate-200 bg-surface`} />
      ))}
    </div>
  );
}

/** Tabla ancha: la asistencia, las notas y la lista de alumnos. */
export function SkeletonTable({ rows = 6 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-surface">
      <div className="border-b border-slate-200 bg-slate-50/80 px-4 py-3">
        <div className={`h-4 w-40 ${BLOCK}`} />
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-3">
            <div className={`h-4 w-44 shrink-0 ${BLOCK}`} />
            <div className="flex flex-1 gap-2">
              {Array.from({ length: 8 }, (_, j) => (
                <div key={j} className={`h-7 w-9 ${BLOCK} opacity-60`} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Las pestañas Alumnos / Asistencia / Notas de un grupo.
 * Los anchos van literales: Tailwind no ve las clases armadas con plantillas.
 */
export function SkeletonTabs() {
  return (
    <div className="mb-6 flex gap-6 border-b border-slate-200 pb-3">
      <div className={`h-4 w-20 ${BLOCK}`} />
      <div className={`h-4 w-24 ${BLOCK}`} />
      <div className={`h-4 w-16 ${BLOCK}`} />
    </div>
  );
}

/** Tarjetas con campos: Mi perfil, datos de contacto, textos de avisos. */
export function SkeletonForm({ cards = 2, fields = 3 }: { cards?: number; fields?: number }) {
  return (
    <div className="flex flex-col gap-4">
      {Array.from({ length: cards }, (_, i) => (
        <div key={i} className="rounded-2xl border border-slate-200 bg-surface p-5">
          <div className={`mb-5 h-5 w-40 ${BLOCK}`} />
          <div className="flex flex-col gap-4">
            {Array.from({ length: fields }, (_, j) => (
              <div key={j} className="space-y-2">
                <div className={`h-3 w-24 ${BLOCK} opacity-70`} />
                <div className={`h-9 w-full ${BLOCK} opacity-50`} />
              </div>
            ))}
          </div>
          <div className={`mt-5 h-9 w-32 ${BLOCK}`} />
        </div>
      ))}
    </div>
  );
}

/** Lista de renglones simples: calendario, avisos, historial. */
export function SkeletonList({ rows = 5 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-surface px-4 py-4">
          <div className={`h-9 w-9 shrink-0 rounded-xl bg-slate-200`} />
          <div className="flex-1 space-y-2">
            <div className={`h-4 w-56 max-w-full ${BLOCK}`} />
            <div className={`h-3 w-32 ${BLOCK} opacity-70`} />
          </div>
        </div>
      ))}
    </div>
  );
}
