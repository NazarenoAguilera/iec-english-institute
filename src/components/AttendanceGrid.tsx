"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveAttendance } from "@/lib/actions/attendance";
import { weekdayLabel } from "@/lib/schedule";
import { buttonClass, inputClass } from "@/components/ui";
import { hasAttendanceChanges } from "@/lib/attendanceChanges";
import { directionForKey, nextFocusableCell, type GridDirection } from "@/lib/gridNavigation";
import { useUnsavedChanges } from "@/lib/useUnsavedChanges";

export type AttendanceColumn = {
  date: string;
  recorded: boolean;
  held: boolean;
  extra: boolean;
  future: boolean;
};

export type AttendanceRow = {
  enrollmentId: string;
  name: string;
  dropped: boolean;
  yearTotal: number;
};

type Mark = "A" | "J";

const cellKey = (enrollmentId: string, date: string) => `${enrollmentId}|${date}`;

function headerParts(date: string) {
  const d = new Date(`${date}T00:00:00.000Z`);
  const weekday = d.getUTCDay() === 0 ? 7 : d.getUTCDay();
  return { label: weekdayLabel(weekday).slice(0, 3), day: d.getUTCDate() };
}

export function AttendanceGrid({
  groupId,
  month,
  columns,
  rows,
  initialMarks,
  minDate,
  maxDate,
}: {
  groupId: string;
  month: string;
  columns: AttendanceColumn[];
  rows: AttendanceRow[];
  initialMarks: Record<string, Mark>;
  minDate: string;
  maxDate: string;
}) {
  const router = useRouter();
  const [marks, setMarks] = useState<Record<string, Mark>>(initialMarks);
  const [held, setHeld] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(columns.map((c) => [c.date, c.held]))
  );
  const [extraDates, setExtraDates] = useState<string[]>([]);
  const [newDate, setNewDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const initialHeld = useMemo(() => Object.fromEntries(columns.map((c) => [c.date, c.held])), [columns]);
  const dirty = hasAttendanceChanges({ marks, initialMarks, held, initialHeld, extraDates });

  useUnsavedChanges(dirty, "Hay asistencia cargada sin guardar. Si salís de esta pantalla se pierde.");

  const allColumns = useMemo(() => {
    const known = new Set(columns.map((c) => c.date));
    const added = extraDates
      .filter((d) => !known.has(d))
      .map((date) => ({ date, recorded: false, held: true, extra: true, future: false }));
    return [...columns, ...added].sort((a, b) => a.date.localeCompare(b.date));
  }, [columns, extraDates]);

  const monthTotals = useMemo(() => {
    const perRow: Record<string, number> = {};
    const perColumn: Record<string, number> = {};
    for (const [key, value] of Object.entries(marks)) {
      if (!value) continue;
      const [enrollmentId, date] = key.split("|");
      if (held[date] === false) continue;
      perRow[enrollmentId] = (perRow[enrollmentId] ?? 0) + 1;
      perColumn[date] = (perColumn[date] ?? 0) + 1;
    }
    return { perRow, perColumn };
  }, [marks, held]);

  function cycle(enrollmentId: string, date: string) {
    setNotice(null);
    setMarks((prev) => {
      const key = cellKey(enrollmentId, date);
      const next = { ...prev };
      if (!prev[key]) next[key] = "A";
      else if (prev[key] === "A") next[key] = "J";
      else delete next[key];
      return next;
    });
  }

  /** Marca directa por teclado, sin tener que ciclar hasta la que se quiere. */
  function setMark(enrollmentId: string, date: string, mark: Mark | null) {
    setNotice(null);
    setMarks((prev) => {
      const key = cellKey(enrollmentId, date);
      const next = { ...prev };
      if (mark) next[key] = mark;
      else delete next[key];
      return next;
    });
  }

  function canFocusCell(rowIndex: number, columnIndex: number) {
    const column = allColumns[columnIndex];
    return !rows[rowIndex].dropped && !column.future && held[column.date] !== false;
  }

  function moveFocus(rowIndex: number, columnIndex: number, direction: GridDirection) {
    const target = nextFocusableCell({
      direction,
      rowIndex,
      columnIndex,
      rowCount: rows.length,
      columnCount: allColumns.length,
      canFocus: canFocusCell,
    });
    if (!target) return false;

    const id = cellKey(rows[target.rowIndex].enrollmentId, allColumns[target.columnIndex].date);
    const next = document.querySelector<HTMLButtonElement>(`[data-cell="${id}"]`);
    if (!next) return false;

    next.focus();
    return true;
  }

  function handleAddDate() {
    if (!newDate) return;
    setExtraDates((prev) => (prev.includes(newDate) ? prev : [...prev, newDate]));
    setHeld((prev) => ({ ...prev, [newDate]: true }));
    setNewDate("");
  }

  function handleSave() {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      try {
        const days = allColumns
          .filter((column) => !column.future)
          .map((column) => ({
            date: column.date,
            held: held[column.date] !== false,
            absences: rows.flatMap((row) => {
              const mark = marks[cellKey(row.enrollmentId, column.date)];
              return mark ? [{ enrollmentId: row.enrollmentId, justified: mark === "J" }] : [];
            }),
          }));
        const result = await saveAttendance(groupId, { month, days });
        setNotice(
          result.alerts > 0
            ? `Asistencia guardada. Se enviaron ${result.alerts} aviso${result.alerts === 1 ? "" : "s"} de faltas.`
            : "Asistencia guardada."
        );
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo guardar la asistencia");
      }
    });
  }

  if (allColumns.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-6 text-sm text-slate-500">
          No hay clases previstas este mes según los días del grupo y el calendario lectivo. Si hubo una clase
          extra, agregá la fecha.
        </p>
        <AddDate
          value={newDate}
          onChange={setNewDate}
          onAdd={handleAddDate}
          min={minDate}
          max={maxDate}
        />
      </div>
    );
  }

  return (
    <div>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-xs text-slate-500">
              <th className="sticky left-0 z-10 min-w-48 bg-slate-50 px-4 py-3 text-left font-semibold uppercase tracking-wider">
                Alumno
              </th>
              {allColumns.map((column) => {
                const parts = headerParts(column.date);
                const isHeld = held[column.date] !== false;
                return (
                  <th key={column.date} className="min-w-16 px-1.5 py-2 text-center font-medium">
                    <div className={`text-sm font-semibold ${isHeld ? "text-slate-800" : "text-slate-400 line-through"}`}>
                      {parts.label} {parts.day}
                    </div>
                    {column.future ? (
                      <span className="text-[10px] text-slate-400">Próxima</span>
                    ) : (
                      <label className="mt-0.5 flex cursor-pointer items-center justify-center gap-1 text-[10px] text-slate-500">
                        <input
                          type="checkbox"
                          checked={!isHeld}
                          onChange={(e) => {
                            setNotice(null);
                            setHeld((prev) => ({ ...prev, [column.date]: !e.target.checked }));
                          }}
                          className="h-3 w-3 rounded border-slate-300 text-brand-600"
                        />
                        Sin clase
                      </label>
                    )}
                    {!column.future && !column.recorded && isHeld && (
                      <span className="mt-0.5 inline-block rounded bg-amber-100 px-1 text-[10px] font-medium text-amber-800">
                        Pendiente
                      </span>
                    )}
                    {column.extra && <span className="mt-0.5 block text-[10px] text-brand-600">Extra</span>}
                  </th>
                );
              })}
              <th className="min-w-20 px-3 py-3 text-center text-xs font-semibold uppercase tracking-wider">Mes</th>
              <th className="min-w-20 px-3 py-3 text-center text-xs font-semibold uppercase tracking-wider">Año</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row, rowIndex) => (
              <tr key={row.enrollmentId} className={row.dropped ? "bg-amber-50/70" : ""}>
                <td
                  className={`sticky left-0 z-10 px-4 py-2 font-medium ${
                    row.dropped ? "bg-amber-50 text-slate-500" : "bg-white text-slate-800"
                  }`}
                >
                  {row.name}
                  {row.dropped && <span className="ml-2 text-xs font-normal text-amber-700">Baja</span>}
                </td>
                {allColumns.map((column, columnIndex) => {
                  const mark = marks[cellKey(row.enrollmentId, column.date)];
                  const isHeld = held[column.date] !== false;
                  const disabled = row.dropped || column.future || !isHeld;
                  return (
                    <td key={column.date} className="px-1.5 py-1.5 text-center">
                      <button
                        type="button"
                        disabled={disabled}
                        data-cell={cellKey(row.enrollmentId, column.date)}
                        onClick={() => cycle(row.enrollmentId, column.date)}
                        onKeyDown={(e) => {
                          const direction = directionForKey(e.key);
                          if (direction) {
                            if (moveFocus(rowIndex, columnIndex, direction)) e.preventDefault();
                            return;
                          }
                          // A falta, J justificada, P presente: más rápido que ciclar con clics.
                          const key = e.key.toLowerCase();
                          const byLetter = key === "a" ? "A" : key === "j" ? "J" : null;
                          if (!byLetter && key !== "p") return;
                          e.preventDefault();
                          setMark(row.enrollmentId, column.date, byLetter);
                        }}
                        aria-label={`${row.name}, ${column.date}: ${mark === "A" ? "falta" : mark === "J" ? "falta justificada" : "presente"}`}
                        className={`h-8 w-10 rounded-md text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                          !isHeld
                            ? "bg-slate-100 text-slate-300"
                            : mark === "A"
                              ? "bg-red-500 text-white hover:bg-red-600"
                              : mark === "J"
                                ? "bg-amber-400 text-white hover:bg-amber-500"
                                : "bg-slate-50 text-slate-300 hover:bg-slate-100"
                        } ${disabled ? "cursor-not-allowed opacity-70" : ""}`}
                      >
                        {!isHeld ? "–" : mark ?? "·"}
                      </button>
                    </td>
                  );
                })}
                <td className="px-3 py-2 text-center font-semibold text-slate-700">{monthTotals.perRow[row.enrollmentId] ?? 0}</td>
                <td className="px-3 py-2 text-center text-slate-500">{row.yearTotal}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-slate-200 bg-slate-50/80 text-xs text-slate-500">
              <td className="sticky left-0 z-10 bg-slate-50 px-4 py-2 font-semibold uppercase tracking-wider">Faltas</td>
              {allColumns.map((column) => (
                <td key={column.date} className="px-1.5 py-2 text-center font-semibold">
                  {held[column.date] === false ? "" : (monthTotals.perColumn[column.date] ?? 0)}
                </td>
              ))}
              <td colSpan={2} />
            </tr>
          </tfoot>
        </table>
      </div>

      <p className="mt-3 text-xs text-slate-500">
        Un clic marca <span className="font-semibold text-red-600">falta (A)</span>, otro{" "}
        <span className="font-semibold text-amber-600">falta justificada (J)</span> y otro la quita. Las justificadas
        cuentan igual que cualquier falta para los avisos.
      </p>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <AddDate value={newDate} onChange={setNewDate} onAdd={handleAddDate} min={minDate} max={maxDate} />
        <div className="flex flex-wrap items-center gap-3">
          {/* El botón nunca se deshabilita: guardar un mes sin faltas es lo que deja registrada la asistencia. */}
          {dirty && <span className="text-xs text-amber-700">Hay cambios sin guardar</span>}
          <button onClick={handleSave} disabled={isPending} className={buttonClass()}>
            {isPending ? "Guardando…" : "Guardar asistencia"}
          </button>
        </div>
      </div>

      {error && (
        <p className="mt-3 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
      {notice && <p className="mt-3 text-sm text-emerald-700">{notice}</p>}
    </div>
  );
}

function AddDate({
  value,
  onChange,
  onAdd,
  min,
  max,
}: {
  value: string;
  onChange: (value: string) => void;
  onAdd: () => void;
  min: string;
  max: string;
}) {
  return (
    <div className="flex items-end gap-2">
      <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-600">
        Clase extra (recuperación, cambio de día…)
        <input
          type="date"
          value={value}
          min={min}
          max={max}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputClass} !w-44`}
        />
      </label>
      <button type="button" onClick={onAdd} disabled={!value} className={buttonClass("secondary")}>
        Agregar fecha
      </button>
    </div>
  );
}
