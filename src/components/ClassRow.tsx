"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { updateClass, deleteClass } from "@/lib/actions/content";
import { DeleteButton } from "@/components/DeleteButton";

export function ClassRow({
  levelId,
  courseId,
  cls,
  index,
  isTeacher,
  isCompleted,
}: {
  levelId: string;
  courseId: string;
  cls: { id: string; title: string; description: string | null };
  index: number;
  isTeacher: boolean;
  isCompleted?: boolean;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(cls.title);
  const [description, setDescription] = useState(cls.description ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    setError(null);
    startTransition(async () => {
      try {
        await updateClass(levelId, courseId, cls.id, title, description);
        setIsEditing(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al guardar");
      }
    });
  }

  if (isEditing) {
    return (
      <div className="rounded-2xl border border-brand-200 bg-surface p-4">
        <input
          value={title}
          aria-label="Titulo de la clase"
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-surface px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          placeholder="Descripción breve (opcional)"
          aria-label="Descripcion de la clase"
          className="mt-2 w-full rounded-lg border border-slate-300 bg-surface px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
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
              setTitle(cls.title);
              setDescription(cls.description ?? "");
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
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-surface p-4 transition hover:shadow-md">
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
          isCompleted ? "bg-emerald-100 text-emerald-700" : "bg-brand-100 text-accent-strong"
        }`}
      >
        {isCompleted ? "✓" : index + 1}
      </span>
      <Link
        href={`/lobby/${levelId}/${courseId}/${cls.id}`}
        className="flex-1 font-medium text-slate-800 hover:text-accent-strong"
      >
        {cls.title}
      </Link>
      {isTeacher && (
        <div className="flex shrink-0 gap-3">
          <button
            onClick={() => setIsEditing(true)}
            className="text-xs font-medium text-accent hover:underline"
          >
            Editar
          </button>
          <DeleteButton
            action={deleteClass.bind(null, levelId, courseId, cls.id)}
            confirmMessage={`¿Eliminar la clase "${cls.title}"? Se eliminará todo su contenido, material y comentarios. Esta acción no se puede deshacer.`}
          />
        </div>
      )}
    </div>
  );
}
