"use client";

import { useState, useTransition } from "react";
import { createMatricula } from "@/lib/actions/matriculas";
import { buttonClass } from "@/components/ui";

export function CreateMatriculaButton() {
  const [newCode, setNewCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleCreate(role: "TEACHER" | "ADMIN") {
    setError(null);
    setCopied(false);
    startTransition(async () => {
      try {
        const code = await createMatricula(role);
        setNewCode(code);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al generar la matrícula");
      }
    });
  }

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <div className="flex flex-wrap gap-2">
        <button onClick={() => handleCreate("TEACHER")} disabled={isPending} className={buttonClass()}>
          {isPending ? "Generando…" : "Matrícula de profesor/a"}
        </button>
        <button
          onClick={() => handleCreate("ADMIN")}
          disabled={isPending}
          className={buttonClass("secondary")}
        >
          Matrícula de administrador/a
        </button>
      </div>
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
                setError("No se pudo copiar. Seleccioná el código manualmente.");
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
