"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createGroup, updateGroup } from "@/lib/actions/groups";
import { WEEKDAYS } from "@/lib/schedule";
import { buttonClass, inputClass, labelClass } from "@/components/ui";

type GroupValues = {
  name: string;
  levelId: string;
  weekdays: number[];
  startTime: string;
  room: string;
  teacherId: string;
};

export function GroupForm({
  levels,
  teachers,
  groupId,
  initial,
  onDone,
}: {
  levels: { id: string; name: string }[];
  /** Solo se informa para administradores: los profesores no reasignan docentes. */
  teachers: { id: string; name: string }[] | null;
  groupId?: string;
  initial?: Partial<GroupValues>;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [values, setValues] = useState<GroupValues>({
    name: initial?.name ?? "",
    levelId: initial?.levelId ?? levels[0]?.id ?? "",
    weekdays: initial?.weekdays ?? [],
    startTime: initial?.startTime ?? "",
    room: initial?.room ?? "",
    teacherId: initial?.teacherId ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function set<K extends keyof GroupValues>(key: K, value: GroupValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function toggleDay(day: number) {
    set(
      "weekdays",
      values.weekdays.includes(day) ? values.weekdays.filter((d) => d !== day) : [...values.weekdays, day]
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const payload = {
          name: values.name,
          levelId: values.levelId,
          weekdays: values.weekdays,
          startTime: values.startTime,
          room: values.room,
          ...(teachers ? { teacherId: values.teacherId || null } : {}),
        };
        if (groupId) {
          await updateGroup(groupId, payload);
          onDone?.();
          router.refresh();
        } else {
          const id = await createGroup(payload);
          router.push(`/lobby/grupos/${id}`);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo guardar el grupo");
      }
    });
  }

  if (levels.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        Primero creá al menos un nivel en la sección Contenido para poder armar grupos.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
      <label className={labelClass}>
        Nombre del grupo
        <input
          value={values.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder="Ej: 1st Year A"
          required
          className={inputClass}
        />
      </label>

      <label className={labelClass}>
        Nivel
        <select
          value={values.levelId}
          onChange={(e) => set("levelId", e.target.value)}
          className={inputClass}
        >
          {levels.map((level) => (
            <option key={level.id} value={level.id}>
              {level.name}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="sm:col-span-2">
        <legend className="mb-1.5 text-sm font-medium text-slate-700">Días de cursada</legend>
        <div className="flex flex-wrap gap-2">
          {WEEKDAYS.map((day) => {
            const checked = values.weekdays.includes(day.value);
            return (
              <label
                key={day.value}
                className={`cursor-pointer select-none rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                  checked
                    ? "border-brand-600 bg-brand-600 text-white"
                    : "border-slate-300 bg-surface text-slate-600 hover:border-brand-300"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleDay(day.value)}
                  className="sr-only"
                />
                {day.label}
              </label>
            );
          })}
        </div>
      </fieldset>

      <label className={labelClass}>
        Horario de inicio
        <input
          type="time"
          value={values.startTime}
          onChange={(e) => set("startTime", e.target.value)}
          className={inputClass}
        />
      </label>

      <label className={labelClass}>
        Aula
        <input
          value={values.room}
          onChange={(e) => set("room", e.target.value)}
          placeholder="Ej: Aula 3"
          className={inputClass}
        />
      </label>

      {teachers && (
        <label className={`${labelClass} sm:col-span-2`}>
          Profesor a cargo
          <select
            value={values.teacherId}
            onChange={(e) => set("teacherId", e.target.value)}
            className={inputClass}
          >
            <option value="">Sin asignar</option>
            {teachers.map((teacher) => (
              <option key={teacher.id} value={teacher.id}>
                {teacher.name}
              </option>
            ))}
          </select>
        </label>
      )}

      {error && <p className="text-sm text-red-600 sm:col-span-2">{error}</p>}

      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" disabled={isPending} className={buttonClass()}>
          {isPending ? "Guardando…" : groupId ? "Guardar cambios" : "Crear grupo"}
        </button>
        {onDone && (
          <button type="button" onClick={onDone} className={buttonClass("secondary")}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
