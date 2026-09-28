"use client";

import { useRef, useState, useTransition } from "react";
import { addAttachmentFile } from "@/lib/actions/content";

export function AddAttachmentFileForm({
  levelId,
  courseId,
  classId,
}: {
  levelId: string;
  courseId: string;
  classId: string;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      try {
        await addAttachmentFile(levelId, courseId, classId, formData);
        formRef.current?.reset();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al subir el archivo");
      }
    });
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="flex flex-col gap-2 sm:flex-row sm:items-center"
    >
      <input
        type="file"
        name="file"
        aria-label="Archivo para adjuntar"
        required
        accept=".pdf,video/*,audio/*,image/*"
        className="flex-1 text-sm text-slate-700"
      />
      <button
        type="submit"
        disabled={isPending}
        className="whitespace-nowrap rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
      >
        {isPending ? "Subiendo..." : "Subir archivo"}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}
