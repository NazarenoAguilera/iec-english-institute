import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { Icon, type IconName } from "@/components/Icon";

const HIGHLIGHTS: { icon: IconName; title: string; text: string }[] = [
  { icon: "book", title: "Todo el contenido de tus clases", text: "Material, ejercicios y links siempre a mano." },
  { icon: "checkSquare", title: "Asistencia y notas al día", text: "Seguí tu evolución mes a mes." },
  { icon: "calendar", title: "Fechas importantes", text: "Exámenes y trabajos prácticos, sin sorpresas." },
];

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-sky-600 via-blue-700 to-blue-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-sky-300/20 blur-3xl"
        />

        <div className="relative inline-flex w-fit items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-lg">
          <Logo size={40} />
          <span className="text-sm font-semibold leading-tight text-slate-900">
            IEC English
            <br />
            Institute
          </span>
        </div>

        <div className="relative max-w-md">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight">
            Tu instituto, en un solo lugar.
          </h2>
          <p className="mt-3 text-sky-100">
            Clases, asistencia, notas y calendario para alumnos y profesores del IEC.
          </p>
          <ul className="mt-8 flex flex-col gap-5">
            {HIGHLIGHTS.map((item) => (
              <li key={item.title} className="flex items-start gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <Icon name={item.icon} className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-sm text-sky-100">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-sky-200">© {new Date().getFullYear()} IEC English Institute</p>
      </section>

      <section className="flex flex-col items-center justify-center bg-slate-50/60 px-4 py-12 sm:px-8">
        <div className="mb-8 lg:hidden">
          <Logo size={48} />
        </div>
        <div className="w-full max-w-md">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
            {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
            <div className="mt-6">{children}</div>
          </div>
          {footer && <div className="mt-6 text-center text-sm text-slate-500">{footer}</div>}
        </div>
      </section>
    </main>
  );
}
