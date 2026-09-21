"use client";

import { useState, useTransition } from "react";
import type { LevelKind } from "@prisma/client";
import { createLevel } from "@/lib/actions/content";
import { LEVEL_KIND_OPTIONS } from "@/components/LevelCard";
import { buttonClass, inputClass } from "@/components/ui";

export function CreateLevelForm() {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<LevelKind>("REGULAR");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        await createLevel(name, kind);
        setName("");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al crear el nivel");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nombre del nivel (ej: 1st Year)"
          aria-label="Nombre del nivel"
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
        <button type="submit" disabled={isPending} className={buttonClass()}>
          {isPending ? "Creando…" : "Crear nivel"}
        </button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}
