import Link from "next/link";
import { Icon } from "@/components/Icon";
import { MONTHLY_LIMIT } from "@/lib/attendance/alerts";
import type { AbsenceSummary } from "@/lib/attendance/summary";
import { Card, SectionTitle } from "@/components/ui";

/**
 * Las faltas del alumno en su pantalla de inicio.
 *
 * Antes solo las veía entrando al detalle de cada grupo, así que se enteraba del problema cuando ya
 * le había llegado el aviso. Acá ve cuántas lleva y cuántas le quedan antes de que salte.
 */
export function MyAbsenceSummary({ summary }: { summary: AbsenceSummary }) {
  const { year, month, justifiedThisMonth, remainingThisMonth, nearLimit, atLimit } = summary;

  return (
    <section className="mb-10">
      <SectionTitle
        action={
          <Link href="/lobby/grupos" className="text-sm font-medium text-brand-600 hover:underline">
            Ver detalle
          </Link>
        }
      >
        Tu asistencia
      </SectionTitle>

      <Card raised={atLimit || nearLimit} className={atLimit ? "border-red-200" : nearLimit ? "border-amber-200" : ""}>
        <div className="flex flex-wrap items-baseline gap-x-8 gap-y-2">
          <Count value={month} label="este mes" />
          <Count value={year} label="en el año" muted />
        </div>

        {month === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            No faltaste ninguna clase este mes. Seguí así.
          </p>
        ) : (
          <p
            className={`mt-4 flex items-start gap-2 text-sm ${
              atLimit ? "text-red-700" : nearLimit ? "text-amber-700" : "text-slate-500"
            }`}
          >
            {(atLimit || nearLimit) && <Icon name="bell" className="mt-0.5 h-4 w-4 shrink-0" />}
            <span>
              {atLimit
                ? `Llegaste a ${MONTHLY_LIMIT} faltas este mes. Si tenés algún problema, hablá con tu profesor/a.`
                : nearLimit
                  ? `Con una falta más llegás a ${MONTHLY_LIMIT} en el mes y se avisa a tu profesor/a.`
                  : `Te quedan ${remainingThisMonth} antes de llegar a ${MONTHLY_LIMIT} en el mes.`}
              {justifiedThisMonth > 0 && (
                <>
                  {" "}
                  {justifiedThisMonth === month ? (
                    month === 1 ? "La falta está justificada, " : "Están todas justificadas, "
                  ) : (
                    <>
                      {justifiedThisMonth} {justifiedThisMonth === 1 ? "está justificada" : "están justificadas"},{" "}
                    </>
                  )}
                  pero las justificadas cuentan igual para el aviso.
                </>
              )}
            </span>
          </p>
        )}
      </Card>
    </section>
  );
}

function Count({ value, label, muted = false }: { value: number; label: string; muted?: boolean }) {
  return (
    <div className="flex items-baseline gap-2">
      <p className={`text-3xl font-semibold ${muted ? "text-slate-400" : "text-slate-900"}`}>{value}</p>
      <p className="text-sm text-slate-500">
        falta{value === 1 ? "" : "s"} {label}
      </p>
    </div>
  );
}
