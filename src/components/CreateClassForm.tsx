"use client";

import { useState, useTransition } from "react";
import { createClass } from "@/lib/actions/content";

export function CreateClassForm({
  levelId,
  courseId,
}: {
  levelId: string;
  courseId: string;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        await createClass(levelId, courseId, title, description);
        setTitle("");
        setDescription("");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al crear la clase");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 rounded-lg border border-brand-200 bg-surface p-4">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Titulo de la clase (ej: Leccion 1)"
        aria-label="Titulo de la clase"
        className="rounded-lg border border-slate-300 bg-surface px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
      />
      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Descripción breve (opcional)"
        aria-label="Descripcion de la clase"
        rows={2}
        className="rounded-lg border border-slate-300 bg-surface px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
      />
      <button
        type="submit"
        disabled={isPending}
        className="self-start rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
      >
        {isPending ? "Creando…" : "Crear clase"}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}
