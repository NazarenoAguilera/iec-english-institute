"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { LevelKind } from "@prisma/client";
import { updateLevel, deleteLevel, moveLevel } from "@/lib/actions/content";
import { ProgressBar } from "@/components/ProgressBar";
import { DeleteButton } from "@/components/DeleteButton";
import { Icon } from "@/components/Icon";
import { Badge, buttonClass, inputClass } from "@/components/ui";

export const LEVEL_KIND_OPTIONS: { value: LevelKind; label: string }[] = [
  { value: "REGULAR", label: "Nivel de inglés" },
  { value: "CONVERSATION", label: "Conversation" },
  { value: "LANGUAGE", label: "Otro idioma (Italiano, Portugués…)" },
];

export function LevelCard({
  level,
  accentClass,
  icon,
  isStaff,
  progress,
  locked,
  canMoveUp,
  canMoveDown,
}: {
  level: { id: string; name: string; description: string | null; kind: LevelKind };
  accentClass: string;
  icon: string;
  isStaff: boolean;
  progress?: { completed: number; total: number };
  locked?: boolean;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
}) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(level.name);
  const [description, setDescription] = useState(level.description ?? "");
  const [kind, setKind] = useState<LevelKind>(level.kind);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    setError(null);
    startTransition(async () => {
      try {
        await updateLevel(level.id, name, description, kind);
        setIsEditing(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al guardar");
      }
    });
  }

  function handleMove(direction: "up" | "down") {
    startTransition(async () => {
      try {
        await moveLevel(level.id, direction);
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo reordenar");
      }
    });
  }

  if (isEditing) {
    return (
      <div className="col-span-full rounded-2xl border border-brand-200 bg-surface p-5 sm:col-span-2">
        <div className="flex flex-col gap-3">
          <input value={name} onChange={(e) => setName(e.target.value)} aria-label="Nombre" className={inputClass} />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder="Descripción breve (opcional)"
            aria-label="Descripcion del nivel"
            className={inputClass}
          />
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as LevelKind)}
            aria-label="Tipo de nivel"
            className={inputClass}
          >
            {LEVEL_KIND_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        <div className="mt-4 flex gap-2">
          <button onClick={handleSave} disabled={isPending} className={buttonClass("primary", "sm")}>
            {isPending ? "Guardando…" : "Guardar"}
          </button>
          <button
            onClick={() => {
              setName(level.name);
              setDescription(level.description ?? "");
              setKind(level.kind);
              setError(null);
              setIsEditing(false);
            }}
            className={buttonClass("secondary", "sm")}
          >
            Cancelar
          </button>
        </div>
      </div>
    );
  }

  const body = (
    <>
      <div className={`h-1.5 w-full ${accentClass}`} />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-2xl">
              {icon}
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold text-slate-900">{level.name}</p>
              {level.kind !== "REGULAR" && (
                <Badge tone="indigo">{level.kind === "CONVERSATION" ? "Conversation" : "Idioma"}</Badge>
              )}
            </div>
          </div>
        </div>

        {level.description && <p className="line-clamp-2 text-sm text-slate-500">{level.description}</p>}

        <div className="mt-auto pt-1">
          {locked ? (
            <p className="flex items-center gap-1.5 text-sm text-slate-400">
              <Icon name="lock" className="h-4 w-4" />
              Contenido de otro curso
            </p>
          ) : progress && progress.total > 0 ? (
            <ProgressBar completed={progress.completed} total={progress.total} />
          ) : (
            <p className="text-sm font-medium text-accent transition group-hover:text-accent-strong">
              Ver cursos &rarr;
            </p>
          )}
        </div>
      </div>
    </>
  );

  return (
    <div
      className={`group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-surface transition ${
        locked ? "opacity-70" : "hover:-translate-y-0.5 hover:shadow-md"
      }`}
    >
      {locked ? (
        <div className="flex flex-1 flex-col">{body}</div>
      ) : (
        <button
          type="button"
          onClick={() => router.push(`/lobby/${level.id}`)}
          className="flex flex-1 flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500"
        >
          {body}
        </button>
      )}

      {isStaff && (
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-2">
          <div className="flex items-center gap-1">
            <button
              onClick={() => handleMove("up")}
              disabled={isPending || !canMoveUp}
              aria-label="Subir nivel"
              className="rounded-md p-1 text-slate-400 transition hover:bg-surface hover:text-slate-700 disabled:opacity-30"
            >
              <Icon name="chevronUp" className="h-4 w-4" />
            </button>
            <button
              onClick={() => handleMove("down")}
              disabled={isPending || !canMoveDown}
              aria-label="Bajar nivel"
              className="rounded-md p-1 text-slate-400 transition hover:bg-surface hover:text-slate-700 disabled:opacity-30"
            >
              <Icon name="chevronDown" className="h-4 w-4" />
            </button>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsEditing(true)}
              className="text-xs font-medium text-accent hover:underline"
            >
              Editar
            </button>
            <DeleteButton
              action={deleteLevel.bind(null, level.id)}
              confirmMessage={`¿Eliminar el nivel "${level.name}"? Se eliminan también todos sus cursos, clases y contenido. Esta acción no se puede deshacer.`}
            />
          </div>
        </div>
      )}
      {error && <p className="px-4 pb-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
