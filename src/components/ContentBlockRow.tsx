"use client";

import { useState, useTransition } from "react";
import { updateContentBlock, deleteContentBlock } from "@/lib/actions/content";
import { DeleteButton } from "@/components/DeleteButton";

export function ContentBlockRow({
  levelId,
  courseId,
  classId,
  block,
  isTeacher,
}: {
  levelId: string;
  courseId: string;
  classId: string;
  block: { id: string; body: string };
  isTeacher: boolean;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [body, setBody] = useState(block.body);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    setError(null);
    startTransition(async () => {
      try {
        await updateContentBlock(levelId, courseId, classId, block.id, body);
        setIsEditing(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al guardar");
      }
    });
  }

  if (isEditing) {
    return (
      <div className="rounded-2xl border border-brand-200 bg-surface p-4">
        <textarea
          value={body}
          aria-label="Texto del fragmento"
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          className="w-full rounded-lg border border-slate-300 bg-surface px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
        />
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        <div className="mt-3 flex gap-2">
          <button
            onClick={handleSave}
            disabled={isPending}
            className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-50"
          >
            {isPending ? "Guardando…" : "Guardar"}
          </button>
          <button
            onClick={() => {
              setBody(block.body);
              setError(null);
              setIsEditing(false);
            }}
            className="rounded-lg border border-slate-300 bg-surface px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
          >
            Cancelar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start justify-between rounded-2xl border border-slate-200 bg-surface p-4">
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{block.body}</p>
      {isTeacher && (
        <div className="ml-4 flex shrink-0 gap-3">
          <button
            onClick={() => setIsEditing(true)}
            className="text-xs font-medium text-accent hover:underline"
          >
            Editar
          </button>
          <DeleteButton
            action={deleteContentBlock.bind(null, levelId, courseId, classId, block.id)}
            confirmMessage="¿Eliminar este fragmento de contenido? Esta acción no se puede deshacer."
          />
        </div>
      )}
    </div>
  );
}
