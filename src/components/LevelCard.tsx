"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateLevel, deleteLevel } from "@/lib/actions/content";
import { ProgressBar } from "@/components/ProgressBar";
import { DeleteButton } from "@/components/DeleteButton";

export function LevelCard({
  level,
  accentClass,
  icon,
  isTeacher,
  progress,
}: {
  level: { id: string; name: string; description: string | null };
  accentClass: string;
  icon: string;
  isTeacher: boolean;
  progress?: { completed: number; total: number };
}) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(level.name);
  const [description, setDescription] = useState(level.description ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    setError(null);
    startTransition(async () => {
      try {
        await updateLevel(level.id, name, description);
        setIsEditing(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al guardar");
      }
    });
  }

  if (isEditing) {
    return (
      <div className="rounded-xl border border-sky-200 bg-white p-5 shadow-sm">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm text-slate-900 outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          placeholder="Descripcion breve (opcional)"
          className="mt-2 w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs text-slate-900 outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
        />
        {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
        <div className="mt-2 flex gap-2">
          <button
            onClick={handleSave}
            disabled={isPending}
            className="rounded-md bg-sky-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
          >
            {isPending ? "..." : "Guardar"}
          </button>
          <button
            onClick={() => {
              setName(level.name);
              setDescription(level.description ?? "");
              setError(null);
              setIsEditing(false);
            }}
            className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Cancelar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={() => router.push(`/lobby/${level.id}`)}
      className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className={`h-2 w-full bg-gradient-to-r ${accentClass}`} />
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xl">{icon}</span>
            <p className="text-lg font-semibold text-slate-900">{level.name}</p>
          </div>
          {isTeacher && (
            <div className="flex shrink-0 gap-2" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={() => setIsEditing(true)}
                className="text-xs font-medium text-sky-600 hover:underline"
              >
                Editar
              </button>
              <DeleteButton
                action={deleteLevel.bind(null, level.id)}
                confirmMessage={`¿Eliminar el nivel "${level.name}"? Se eliminaran tambien todos sus cursos, clases y contenido. Esta accion no se puede deshacer.`}
              />
            </div>
          )}
        </div>

        {level.description && (
          <p className="line-clamp-2 text-sm text-slate-500">{level.description}</p>
        )}

        <div className="mt-auto pt-1">
          {progress && progress.total > 0 ? (
            <ProgressBar completed={progress.completed} total={progress.total} />
          ) : (
            <p className="text-sm text-slate-400 transition group-hover:text-sky-600">
              Ver cursos &rarr;
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
