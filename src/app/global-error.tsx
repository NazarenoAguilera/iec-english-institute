"use client";

import { useEffect } from "react";
import "./globals.css";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="es">
      <body>
        <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gradient-to-b from-sky-50 to-white px-4 text-center font-sans">
          <div>
            <h1 className="text-3xl font-semibold text-slate-900">Algo salio mal</h1>
            <p className="mt-2 max-w-sm text-slate-500">
              Ocurrio un error inesperado al cargar la pagina. Intenta de nuevo.
            </p>
          </div>
          <button
            onClick={reset}
            className="rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
          >
            Reintentar
          </button>
        </main>
      </body>
    </html>
  );
}
