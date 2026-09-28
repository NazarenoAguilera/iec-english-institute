"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { EventType } from "@prisma/client";
import { createEvent, updateEvent } from "@/lib/actions/events";
import { EVENT_TYPES, EVENT_TYPE_LABEL, isNonClassType } from "@/lib/events";
import { buttonClass, inputClass, labelClass } from "@/components/ui";

export type ScopeOption = { value: string; label: string };

type Values = {
  title: string;
  type: EventType;
  date: string;
  endDate: string;
  scope: string;
  matchWeekday: boolean;
  description: string;
};

export function EventForm({
  scopes,
  canNonClass,
  nonClassOnly = false,
  eventId,
  initial,
  defaultDate,
  onDone,
}: {
  scopes: ScopeOption[];
  /** Solo la administración puede cargar feriados y recesos. */
  canNonClass: boolean;
  /** En la pantalla de calendario lectivo solo se cargan feriados y recesos. */
  nonClassOnly?: boolean;
  eventId?: string;
  initial?: Partial<Values>;
  defaultDate?: string;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [values, setValues] = useState<Values>({
    title: initial?.title ?? "",
    type: initial?.type ?? "EXAM",
    date: initial?.date ?? defaultDate ?? "",
    endDate: initial?.endDate ?? "",
    scope: initial?.scope ?? scopes[0]?.value ?? "",
    matchWeekday: initial?.matchWeekday ?? false,
    description: initial?.description ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const types = EVENT_TYPES.filter((type) =>
    nonClassOnly ? isNonClassType(type) : canNonClass || !isNonClassType(type)
  );
  const isLevelScope = values.scope.startsWith("level:");
  const nonClass = isNonClassType(values.type);

  function set<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    startTransition(async () => {
      try {
        const payload = {
          title: values.title,
          type: values.type,
          date: values.date,
          endDate: values.endDate,
          description: values.description,
          scope: nonClass ? "institute" : values.scope,
          matchWeekday: isLevelScope && values.matchWeekday,
        };
        if (eventId) {
          await updateEvent(eventId, payload);
          onDone?.();
        } else {
          await createEvent(payload);
          setValues((prev) => ({ ...prev, title: "", description: "" }));
          setNotice(
            nonClass
              ? "Día sin clases agregado al calendario."
              : "Evento agregado. Los alumnos alcanzados ya recibieron el aviso."
          );
        }
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo guardar el evento");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
      <label className={`${labelClass} sm:col-span-2`}>
        Título
        <input
          value={values.title}
          onChange={(e) => set("title", e.target.value)}
          placeholder="Ej: Examen de Present Perfect"
          required
          className={inputClass}
        />
      </label>

      <label className={labelClass}>
        Tipo
        <select value={values.type} onChange={(e) => set("type", e.target.value as EventType)} className={inputClass}>
          {types.map((type) => (
            <option key={type} value={type}>
              {EVENT_TYPE_LABEL[type]}
            </option>
          ))}
        </select>
      </label>

      <label className={labelClass}>
        Para
        <select
          value={nonClass ? "institute" : values.scope}
          onChange={(e) => set("scope", e.target.value)}
          disabled={nonClass}
          className={inputClass}
        >
          {(nonClass ? [{ value: "institute", label: "Todo el instituto" }] : scopes).map((scope) => (
            <option key={scope.value} value={scope.value}>
              {scope.label}
            </option>
          ))}
        </select>
      </label>

      <label className={labelClass}>
        Fecha
        <input type="date" value={values.date} onChange={(e) => set("date", e.target.value)} required className={inputClass} />
      </label>

      <label className={labelClass}>
        Hasta (opcional, para varios días)
        <input type="date" value={values.endDate} onChange={(e) => set("endDate", e.target.value)} className={inputClass} />
      </label>

      {isLevelScope && !nonClass && (
        <label className="flex items-start gap-2 text-sm text-slate-600 sm:col-span-2">
          <input
            type="checkbox"
            checked={values.matchWeekday}
            onChange={(e) => set("matchWeekday", e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          Solo para los grupos que cursan ese día de la semana (útil para cronogramas con una fecha para lunes y
          miércoles y otra para martes y jueves)
        </label>
      )}

      <label className={`${labelClass} sm:col-span-2`}>
        Detalle (opcional)
        <textarea
          value={values.description}
          onChange={(e) => set("description", e.target.value)}
          rows={2}
          className={inputClass}
        />
      </label>

      {error && (
        <p className="text-sm text-red-600 sm:col-span-2" role="alert">
          {error}
        </p>
      )}
      {notice && <p className="text-sm text-emerald-700 sm:col-span-2">{notice}</p>}

      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" disabled={isPending} className={buttonClass()}>
          {isPending ? "Guardando…" : eventId ? "Guardar cambios" : "Agregar evento"}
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
