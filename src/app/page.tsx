import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Logo } from "@/components/Logo";
import { Icon, type IconName } from "@/components/Icon";
import { buttonClass } from "@/components/ui";

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "book",
    title: "Clases y material",
    text: "Todo el contenido de cada nivel, con archivos, links y videos, siempre disponible.",
  },
  {
    icon: "checkSquare",
    title: "Asistencia y notas",
    text: "Seguimiento claro de tu cursada, mes a mes, para alumnos y profesores.",
  },
  {
    icon: "calendar",
    title: "Calendario y avisos",
    text: "Exámenes, trabajos prácticos y recordatorios importantes dentro de la plataforma.",
  },
];

export default async function Home() {
  const session = await auth();

  if (session?.user) {
    redirect("/lobby");
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-sky-50 via-white to-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <div className="flex items-center gap-3">
          <Logo size={36} />
          <span className="text-sm font-semibold leading-tight text-slate-900">
            IEC English Institute
          </span>
        </div>
        <Link href="/login" className={buttonClass("secondary")}>
          Iniciar sesión
        </Link>
      </header>

      <section className="mx-auto max-w-4xl px-4 pb-16 pt-14 text-center sm:px-6 sm:pt-20">
        <p className="mb-4 inline-flex rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-sky-700">
          Plataforma del instituto
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
          Tus clases, tu asistencia y tus notas, en un solo lugar.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-500">
          La plataforma de IEC English Institute para alumnos y profesores: contenido de cada nivel,
          seguimiento de la cursada y avisos importantes.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/login" className={`${buttonClass()} !px-6 !py-3`}>
            Iniciar sesión
          </Link>
          <Link href="/register" className={`${buttonClass("secondary")} !px-6 !py-3`}>
            Crear cuenta
          </Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-5 px-4 pb-20 sm:grid-cols-3 sm:px-6">
        {FEATURES.map((feature) => (
          <div key={feature.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <Icon name={feature.icon} className="h-5 w-5" />
            </span>
            <h2 className="mt-4 font-semibold text-slate-900">{feature.title}</h2>
            <p className="mt-1.5 text-sm text-slate-500">{feature.text}</p>
          </div>
        ))}
      </section>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} IEC English Institute ·{" "}
        <Link href="/privacidad" className="hover:underline">
          Política de privacidad
        </Link>
      </footer>
    </main>
  );
}
