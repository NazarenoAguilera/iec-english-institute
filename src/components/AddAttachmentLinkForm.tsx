"use client";

import { useState, useTransition } from "react";
import { addAttachmentLink } from "@/lib/actions/content";

export function AddAttachmentLinkForm({
  levelId,
  courseId,
  classId,
}: {
  levelId: string;
  courseId: string;
  classId: string;
}) {
  const [url, setUrl] = useState("");
  const [filename, setFilename] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        await addAttachmentLink(levelId, courseId, classId, url, filename);
        setUrl("");
        setFilename("");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al agregar el material");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <input
        value={filename}
        onChange={(e) => setFilename(e.target.value)}
        placeholder="Nombre (ej: Video leccion 1)"
        aria-label="Nombre del material"
        className="rounded-lg border border-slate-300 bg-surface px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 sm:w-56"
      />
      <input
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="URL del material (link externo)"
        aria-label="Direccion del material"
        className="flex-1 rounded-lg border border-slate-300 bg-surface px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
      />
      <button
        type="submit"
        disabled={isPending}
        className="whitespace-nowrap rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
      >
        {isPending ? "Agregando…" : "Agregar material"}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}
