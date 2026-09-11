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
        className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 sm:w-56"
      />
      <input
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="URL del material (link externo)"
        className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
      />
      <button
        type="submit"
        disabled={isPending}
        className="whitespace-nowrap rounded-md bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
      >
        {isPending ? "Agregando..." : "Agregar material"}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}
