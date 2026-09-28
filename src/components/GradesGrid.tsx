"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveGrades } from "@/lib/actions/grades";
import {
  KIND_LABEL,
  PASSING_TENTHS,
  PERIODS,
  SPECIALS,
  gradeKey,
  normalizeGradeInput,
  parseGrade,
  type GradeKind,
} from "@/lib/grading";
import { buttonClass } from "@/components/ui";
import { directionForKey, nextFocusableCell } from "@/lib/gridNavigation";
import { useUnsavedChanges } from "@/lib/useUnsavedChanges";

export type GradeRow = { enrollmentId: string; name: string; dropped: boolean };
export type CellValue = { value: string; retaken: boolean };

const cellId = (enrollmentId: string, key: string) => `${enrollmentId}|${key}`;

type Column = { key: string; short: string; title: string };

const PERIOD_COLUMNS = PERIODS.map((period) => ({
  id: period.id,
  label: `${period.month} · ${period.label}`,
  columns: period.kinds.map<Column>((kind: GradeKind) => ({
    key: gradeKey(period.id, kind),
    short: kind,
    title: KIND_LABEL[kind],
  })),
  monthIndex: period.monthIndex,
}));

const SPECIAL_SHORT: Record<string, string> = { CONF1: "Conf. 1", CONF2: "Conf. 2", LEC1: "Lect. 1", LEC2: "Lect. 2" };

const SPECIAL_COLUMNS: Column[] = SPECIALS.map((s) => ({ key: s.key, short: SPECIAL_SHORT[s.key], title: s.label }));

/** Las columnas en el mismo orden en que se dibujan, para que las flechas laterales sigan lo que se ve. */
const COLUMN_KEYS: string[] = [
  ...PERIOD_COLUMNS.flatMap((period) => period.columns.map((column) => column.key)),
  ...SPECIAL_COLUMNS.map((column) => column.key),
];

export function GradesGrid({
  groupId,
  rows,
  initial,
  monthlyAbsences,
}: {
  groupId: string;
  rows: GradeRow[];
  initial: Record<string, CellValue>;
  /** Faltas del mes de cada período: `${enrollmentId}|${periodId}` */
  monthlyAbsences: Record<string, number>;
}) {
  const router = useRouter();
  const [cells, setCells] = useState<Record<string, CellValue>>(initial);
  const [dirty, setDirty] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useUnsavedChanges(dirty.size > 0, "Hay notas cargadas sin guardar. Si salís de esta pantalla se pierden.");

  function update(id: string, patch: Partial<CellValue>) {
    setNotice(null);
    setCells((prev) => ({ ...prev, [id]: { ...(prev[id] ?? { value: "", retaken: false }), ...patch } }));
    setDirty((prev) => new Set(prev).add(id));
  }

  /** Mueve el foco con las flechas. Devuelve si encontró una celda, para no comerse la tecla al llegar al borde. */
  function moveFocus(enrollmentId: string, key: string, direction: ReturnType<typeof directionForKey>) {
    if (!direction) return false;

    const target = nextFocusableCell({
      direction,
      rowIndex: rows.findIndex((r) => r.enrollmentId === enrollmentId),
      columnIndex: COLUMN_KEYS.indexOf(key),
      rowCount: rows.length,
      columnCount: COLUMN_KEYS.length,
      canFocus: (rowIndex) => !rows[rowIndex].dropped,
    });
    if (!target) return false;

    const id = cellId(rows[target.rowIndex].enrollmentId, COLUMN_KEYS[target.columnIndex]);
    const next = document.querySelector<HTMLInputElement>(`[data-cell="${id}"]`);
    if (!next) return false;

    next.focus();
    next.select();
    return true;
  }

  function handleSave() {
    setError(null);
    setNotice(null);

    const changes = [...dirty].map((id) => {
      const [enrollmentId, key] = id.split("|");
      const cell = cells[id] ?? { value: "", retaken: false };
      return { enrollmentId, key, value: cell.value, retaken: cell.retaken };
    });

    const invalid = changes.find((c) => !parseGrade(c.value).ok);
    if (invalid) {
      setError(`"${invalid.value}" no es una nota válida. Usá un número del 1 al 10 con un decimal (o 0).`);
      return;
    }

    startTransition(async () => {
      try {
        const result = await saveGrades(groupId, changes);
        setDirty(new Set());
        setNotice(result.saved === 0 ? "No había cambios para guardar." : `Se guardaron ${result.saved} nota${result.saved === 1 ? "" : "s"}.`);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudieron guardar las notas");
      }
    });
  }

  function renderCell(row: GradeRow, column: Column, groupStart = false) {
    const id = cellId(row.enrollmentId, column.key);
    const cell = cells[id];
    const value = cell?.value ?? "";
    const parsed = parseGrade(value);
    const invalid = !parsed.ok;
    const tenths = parsed.ok ? parsed.tenths : null;
    const failing = tenths !== null && tenths < PASSING_TENTHS;
    const retaken = cell?.retaken ?? false;

    return (
      <td key={column.key} className={`px-0.5 py-1 text-center ${groupStart ? "border-l border-slate-200" : ""}`}>
        <div className="group relative mx-auto w-12">
          <input
            data-cell={id}
            value={value}
            disabled={row.dropped}
            inputMode="decimal"
            maxLength={4}
            aria-label={`${row.name}, ${column.title}`}
            aria-invalid={invalid}
            onChange={(e) => update(id, { value: normalizeGradeInput(e.target.value) })}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                moveFocus(row.enrollmentId, column.key, "down");
                return;
              }

              const direction = directionForKey(e.key);
              if (!direction) return;

              // Izquierda y derecha mueven el cursor dentro del número mientras haya texto de ese lado:
              // recién en el borde saltan de columna, así que corregir un "8,5" sigue funcionando.
              if (direction === "left" || direction === "right") {
                const input = e.currentTarget;
                const caret = direction === "left" ? input.selectionStart : input.selectionEnd;
                const edge = direction === "left" ? 0 : input.value.length;
                if (input.selectionStart !== input.selectionEnd || caret !== edge) return;
              }

              if (moveFocus(row.enrollmentId, column.key, direction)) e.preventDefault();
            }}
            className={`h-8 w-12 rounded-md border text-center text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 disabled:bg-slate-50 ${
              invalid
                ? "border-red-400 bg-red-50 text-red-700"
                : retaken
                  ? "border-orange-300 bg-orange-200 font-semibold text-slate-900"
                  : failing
                    ? "border-slate-200 bg-surface font-semibold text-red-600"
                    : "border-slate-200 bg-surface text-slate-800"
            }`}
          />
          {value !== "" && !row.dropped && (
            <button
              type="button"
              onClick={() => update(id, { retaken: !retaken })}
              aria-pressed={retaken}
              title={retaken ? "Quitar marca de recuperatorio" : "Marcar como recuperatorio"}
              className={`absolute -right-1 -top-1.5 h-4 w-4 rounded-full text-[9px] font-bold leading-none transition ${
                retaken
                  ? "bg-orange-500 text-white"
                  : "bg-slate-200 text-slate-500 opacity-0 hover:bg-orange-300 focus:opacity-100 group-hover:opacity-100"
              }`}
            >
              R
            </button>
          )}
        </div>
      </td>
    );
  }

  return (
    <div>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-surface shadow-sm">
        <table className="border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-xs text-slate-600">
              <th rowSpan={2} className="sticky left-0 z-10 min-w-48 bg-slate-50 px-4 py-3 text-left font-semibold uppercase tracking-wider">
                Alumno
              </th>
              {PERIOD_COLUMNS.map((period) => (
                <th
                  key={period.id}
                  colSpan={period.columns.length + 1}
                  className="border-l border-slate-200 px-2 py-2 text-center font-semibold"
                >
                  {period.label}
                </th>
              ))}
              <th colSpan={SPECIAL_COLUMNS.length} className="border-l border-slate-200 px-2 py-2 text-center font-semibold">
                Especiales
              </th>
            </tr>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] text-slate-500">
              {PERIOD_COLUMNS.map((period) => (
                <PeriodHeaderCells key={period.id} columns={period.columns} />
              ))}
              {SPECIAL_COLUMNS.map((column, index) => (
                <th
                  key={column.key}
                  title={column.title}
                  className={`px-1 py-1.5 text-center font-medium ${index === 0 ? "border-l border-slate-200" : ""}`}
                >
                  {column.short}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.enrollmentId} className={row.dropped ? "bg-amber-50/70" : ""}>
                <td
                  className={`sticky left-0 z-10 px-4 py-1.5 font-medium ${
                    row.dropped ? "bg-amber-50 text-slate-500" : "bg-surface text-slate-800"
                  }`}
                >
                  {row.name}
                  {row.dropped && <span className="ml-2 text-xs font-normal text-amber-700">Baja</span>}
                </td>
                {PERIOD_COLUMNS.map((period) => (
                  <PeriodCells
                    key={period.id}
                    period={period}
                    row={row}
                    absences={monthlyAbsences[cellId(row.enrollmentId, period.id)] ?? 0}
                    renderCell={renderCell}
                  />
                ))}
                {SPECIAL_COLUMNS.map((column, index) => renderCell(row, column, index === 0))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-slate-500">
        Notas del 1 al 10 con un decimal (o 0 si no asistió o entregó en blanco). Se aprueba con 7 o más; las
        menores a 7 se ven en rojo. Para un recuperatorio, escribí la nota final y tocá la <strong>R</strong> de la
        celda: queda en naranja. La columna <strong>I</strong> son las inasistencias del mes y se calcula sola desde la
        asistencia.
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button onClick={handleSave} disabled={isPending || dirty.size === 0} className={buttonClass()}>
          {isPending ? "Guardando…" : "Guardar notas"}
        </button>
        {dirty.size > 0 && <span className="text-xs text-amber-700">Hay {dirty.size} cambio{dirty.size === 1 ? "" : "s"} sin guardar</span>}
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

function PeriodHeaderCells({ columns }: { columns: Column[] }) {
  return (
    <>
      {columns.map((column, index) => (
        <th
          key={column.key}
          title={column.title}
          className={`px-1 py-1.5 text-center font-medium ${index === 0 ? "border-l border-slate-200" : ""}`}
        >
          {column.short}
        </th>
      ))}
      <th title="Inasistencias del mes" className="bg-brand-50 px-1 py-1.5 text-center font-semibold text-accent-strong">
        I
      </th>
    </>
  );
}

function PeriodCells({
  period,
  row,
  absences,
  renderCell,
}: {
  period: (typeof PERIOD_COLUMNS)[number];
  row: GradeRow;
  absences: number;
  renderCell: (row: GradeRow, column: Column, groupStart?: boolean) => React.ReactNode;
}) {
  return (
    <>
      {period.columns.map((column, index) => renderCell(row, column, index === 0))}
      <td className="bg-brand-50/70 px-2 text-center text-sm font-semibold text-accent-strong">{absences}</td>
    </>
  );
}
