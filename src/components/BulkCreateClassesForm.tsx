"use client";

import { useState, useTransition } from "react";
import { createClassesBulk } from "@/lib/actions/content";

export function BulkCreateClassesForm({
  levelId,
  courseId,
}: {
  levelId: string;
  courseId: string;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      try {
        const count = await createClassesBulk(levelId, courseId, text);
        setText("");
        setSuccess(`Se ${count === 1 ? "creo" : "crearon"} ${count} clase${count === 1 ? "" : "s"}.`);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al crear las clases");
      }
    });
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-2 text-xs font-medium text-accent hover:underline"
      >
        ¿Cargar varias clases a la vez?
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-2 flex flex-col gap-2 rounded-lg border border-brand-200 bg-surface p-4"
    >
      <p className="text-xs text-slate-500">
        Un titulo de clase por linea. Opcionalmente agrega una descripcion despues de &quot;|&quot;
        (ej: <span className="font-mono">Leccion 3 | Pasado simple</span>).
      </p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={5}
        aria-label="Clases a crear, una por renglon"
        placeholder={"Leccion 3\nLeccion 4 | Pasado simple\nLeccion 5"}
        className="rounded-lg border border-slate-300 bg-surface px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
      />
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="self-start rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {isPending ? "Creando…" : "Crear clases"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-xs font-medium text-slate-500 hover:underline"
        >
          Cancelar
        </button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {success && <p className="text-sm text-emerald-600">{success}</p>}
    </form>
  );
}
