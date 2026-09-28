"use client";

import { useState, useTransition } from "react";
import { addContentBlock } from "@/lib/actions/content";

export function AddContentBlockForm({
  levelId,
  courseId,
  classId,
}: {
  levelId: string;
  courseId: string;
  classId: string;
}) {
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        await addContentBlock(levelId, courseId, classId, body);
        setBody("");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al agregar el fragmento");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Agregar un fragmento de contenido..."
        aria-label="Nuevo fragmento de contenido"
        rows={3}
        className="rounded-lg border border-slate-300 bg-surface px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
      />
      <button
        type="submit"
        disabled={isPending}
        className="self-start rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
      >
        {isPending ? "Agregando…" : "Agregar fragmento"}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}
