"use client";

import { useState, useTransition } from "react";
import { createMatricula } from "@/lib/actions/matriculas";

export function CreateMatriculaButton() {
  const [newCode, setNewCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleCreate() {
    setError(null);
    setCopied(false);
    startTransition(async () => {
      try {
        const code = await createMatricula();
        setNewCode(code);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al generar la matricula");
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        onClick={handleCreate}
        disabled={isPending}
        className="whitespace-nowrap rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"
      >
        {isPending ? "Generando..." : "Generar matricula"}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {newCode && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm">
          <span className="font-mono font-semibold text-emerald-800">{newCode}</span>
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(newCode);
                setCopied(true);
              } catch {
                setError("No se pudo copiar. Selecciona el codigo manualmente.");
              }
            }}
            className="text-xs font-medium text-emerald-700 hover:underline"
          >
            {copied ? "Copiado" : "Copiar"}
          </button>
        </div>
      )}
    </div>
  );
}
