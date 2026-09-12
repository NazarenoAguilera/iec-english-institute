"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateLevel } from "@/lib/actions/content";

export function LevelCard({
  level,
  accentClass,
  isTeacher,
}: {
  level: { id: string; name: string };
  accentClass: string;
  isTeacher: boolean;
}) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(level.name);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    setError(null);
    startTransition(async () => {
      try {
        await updateLevel(level.id, name);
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
      className="group cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className={`h-2 w-full bg-gradient-to-r ${accentClass}`} />
      <div className="flex items-start justify-between gap-2 p-5">
        <div>
          <p className="text-lg font-semibold text-slate-900">{level.name}</p>
          <p className="mt-1 text-sm text-slate-400 transition group-hover:text-sky-600">
            Ver cursos &rarr;
          </p>
        </div>
        {isTeacher && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsEditing(true);
            }}
            className="shrink-0 text-xs font-medium text-sky-600 hover:underline"
          >
            Editar
          </button>
        )}
      </div>
    </div>
  );
}
