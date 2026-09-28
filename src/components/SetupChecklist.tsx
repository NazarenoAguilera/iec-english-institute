import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Card } from "@/components/ui";
import type { SetupStep } from "@/lib/setup";

export function SetupChecklist({ year, steps }: { year: number; steps: SetupStep[] }) {
  const required = steps.filter((s) => !s.optional);
  const doneCount = required.filter((s) => s.done).length;

  return (
    // Levantada a propósito: es la única tarjeta del inicio que pide hacer algo.
    <Card raised className="mb-10">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Puesta en marcha del año {year}</h2>
          <p className="mt-1 text-sm text-slate-500">
            Los pasos para dejar la plataforma lista. Este recuadro desaparece cuando estén completos.
          </p>
        </div>
        <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-accent-strong">
          {doneCount} de {required.length}
        </span>
      </div>

      <ol className="mt-4 divide-y divide-slate-100">
        {steps.map((step) => (
          <li key={step.key}>
            <Link
              href={step.href}
              className="group -mx-2 flex items-start gap-3 rounded-xl px-2 py-3 transition hover:bg-slate-50"
            >
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                  step.done ? "bg-emerald-500 text-white" : "border-2 border-slate-300 text-transparent"
                }`}
                aria-hidden="true"
              >
                <Icon name="check" className="h-3.5 w-3.5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block text-sm font-medium ${step.done ? "text-slate-500" : "text-slate-900"}`}>
                  {step.title}
                  {step.optional && <span className="ml-2 text-xs font-normal text-slate-400">Opcional</span>}
                </span>
                <span className="block text-sm text-slate-500">{step.detail}</span>
              </span>
              <span className="sr-only">{step.done ? "Completo" : "Pendiente"}</span>
              <Icon
                name="chevronRight"
                className="mt-1 h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-accent"
              />
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  );
}
