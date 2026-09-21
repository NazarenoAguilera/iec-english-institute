"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveAcademicYear } from "@/lib/actions/events";
import { buttonClass, inputClass, labelClass } from "@/components/ui";

export function AcademicYearForm({
  year,
  initialStart,
  initialEnd,
}: {
  year: number;
  initialStart: string;
  initialEnd: string;
}) {
  const router = useRouter();
  const [start, setStart] = useState(initialStart);
  const [end, setEnd] = useState(initialEnd);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        setSaved(false);
        startTransition(async () => {
          try {
            await saveAcademicYear({ year, startDate: start, endDate: end });
            setSaved(true);
            router.refresh();
          } catch (err) {
            setError(err instanceof Error ? err.message : "No se pudo guardar");
          }
        });
      }}
      className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
    >
      <label className={labelClass}>
        Inicio de clases {year}
        <input type="date" value={start} onChange={(e) => setStart(e.target.value)} required className={inputClass} />
      </label>
      <label className={labelClass}>
        Fin de clases {year}
        <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} required className={inputClass} />
      </label>
      <button type="submit" disabled={isPending} className={buttonClass()}>
        {isPending ? "Guardando…" : "Guardar ciclo"}
      </button>
      {error && (
        <p className="text-sm text-red-600 sm:col-span-3" role="alert">
          {error}
        </p>
      )}
      {saved && <p className="text-sm text-emerald-700 sm:col-span-3">Ciclo lectivo guardado.</p>}
    </form>
  );
}
