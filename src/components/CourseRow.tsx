"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { updateCourse, deleteCourse } from "@/lib/actions/content";
import { ProgressBar } from "@/components/ProgressBar";
import { DeleteButton } from "@/components/DeleteButton";

export function CourseRow({
  levelId,
  course,
  isTeacher,
  progress,
}: {
  levelId: string;
  course: { id: string; title: string; classCount: number };
  isTeacher: boolean;
  progress?: { completed: number; total: number };
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(course.title);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    setError(null);
    startTransition(async () => {
      try {
        await updateCourse(levelId, course.id, title);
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
          aria-label="Nombre del curso"
          onChange={(e) => setTitle(e.target.value)}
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
              setTitle(course.title);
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
    <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-surface p-4 transition hover:shadow-md">
      <Link href={`/lobby/${levelId}/${course.id}`} className="flex-1">
        <p className="font-medium text-slate-800 hover:text-accent-strong">
          {course.title}{" "}
          <span className="font-normal text-slate-400">
            ({course.classCount} clase{course.classCount === 1 ? "" : "s"})
          </span>
        </p>
        {progress && progress.total > 0 && (
          <div className="mt-2 max-w-xs">
            <ProgressBar completed={progress.completed} total={progress.total} />
          </div>
        )}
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
            action={deleteCourse.bind(null, levelId, course.id)}
            confirmMessage={`¿Eliminar el curso "${course.title}"? Se eliminarán tambien todas sus clases y contenido. Esta acción no se puede deshacer.`}
          />
        </div>
      )}
    </div>
  );
}
