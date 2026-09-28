"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function ErrorPage({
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
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-brand-50 px-4 text-center">
      <Logo size={56} />
      <div>
        <h1 className="text-3xl font-semibold text-slate-900">Algo salio mal</h1>
        <p className="mt-2 max-w-sm text-slate-500">
          Ocurrio un error inesperado. Intenta de nuevo; si el problema sigue, avisale al
          instituto.
        </p>
      </div>
      <div className="flex gap-3">
        <button
          onClick={reset}
          className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          Reintentar
        </button>
        <Link
          href="/lobby"
          className="rounded-lg border border-brand-200 bg-surface px-5 py-2.5 text-sm font-semibold text-accent-strong shadow-sm transition hover:bg-brand-50"
        >
          Volver al lobby
        </Link>
      </div>
    </main>
  );
}
