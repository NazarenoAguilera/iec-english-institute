import Link from "next/link";
import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { InstituteFooter } from "@/components/InstituteFooter";
import { ContactDetails } from "@/components/ContactDetails";
import { hasContact } from "@/lib/contact";
import { getContactInfo } from "@/lib/siteSettings";

export const metadata: Metadata = {
  title: "Politica de privacidad · IEC English Institute",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="mb-2 text-lg font-semibold text-slate-900">{title}</h2>
      <div className="flex flex-col gap-3 text-sm leading-relaxed text-slate-600">{children}</div>
    </section>
  );
}

export default async function PrivacyPage() {
  const contact = await getContactInfo();

  return (
    <div className="flex min-h-screen flex-col bg-brand-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <Logo size={32} />
            <span className="text-base font-semibold tracking-tight text-slate-900">
              IEC English Institute
            </span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <Link href="/register" className="text-sm font-medium text-brand-600 hover:underline">
          &larr; Volver a registro
        </Link>

        <h1 className="mb-1 mt-4 text-2xl font-semibold text-slate-900">
          Politica de privacidad
        </h1>
        <p className="mb-8 text-xs text-slate-400">Ultima actualizacion: septiembre de 2026</p>

        <Section title="1. Que informacion recopilamos">
          <p>Para poder darte una cuenta y gestionar tus clases, guardamos:</p>
          <ul className="ml-5 list-disc">
            <li>Tu nombre, apellido y direccion de email.</li>
            <li>Tu contraseña, nunca en texto plano: se guarda encriptada (hasheada) y ni el equipo del instituto puede leerla.</li>
            <li>Tu rol (alumno, profesor o administrador) y, si sos parte del equipo, el numero de matricula con el que te registraste.</li>
            <li>
              Los cursos (grupos) en los que estas inscripto: tu nombre figura en la lista del grupo,
              que ven el profesor a cargo y la administracion del instituto.
            </li>
            <li>
              Tu progreso en las clases (que clases completaste), los comentarios que escribis, y
              el material que subis o que un profesor sube para vos (archivos, links).
            </li>
            <li>
              Tu asistencia (los dias que faltaste a clase) y tus notas. Las carga tu profesor y las ven
              unicamente vos, tu profesor y la administracion del instituto: ningun otro alumno puede verlas.
            </li>
            <li>
              Un historial de quien cargo o modifico notas y asistencia, y cuando. Lo ve unicamente la
              administracion del instituto y se elimina si se elimina al alumno de las listas.
            </li>
          </ul>
        </Section>

        <Section title="2. Para que usamos esta informacion">
          <p>
            Unicamente para operar la plataforma: darte acceso a tus clases, mostrarte tu
            progreso, permitir que profesores y alumnos se comuniquen por comentarios, y
            avisarte (notificaciones dentro de la plataforma, o por email si activaste la
            recuperacion de contraseña) sobre contenido nuevo, respuestas a tus comentarios, fechas de
            examenes y trabajos practicos, inasistencias reiteradas y recordatorios del pago de la cuota
            y del derecho de examen. Estos ultimos son solo avisos: la plataforma no procesa ni registra pagos.
          </p>
          <p>No vendemos ni compartimos tus datos con fines publicitarios ni de marketing.</p>
        </Section>

        <Section title="3. Con quien compartimos datos">
          <p>
            Usamos un numero reducido de proveedores de infraestructura para hacer funcionar la
            plataforma, cada uno con acceso solo a lo que necesita para su tarea:
          </p>
          <ul className="ml-5 list-disc">
            <li>
              <span className="font-medium text-slate-700">Supabase</span>: aloja la base de
              datos y los archivos que subis (PDFs, videos, imagenes, audios).
            </li>
            <li>
              <span className="font-medium text-slate-700">Vercel</span>: aloja la aplicacion
              web.
            </li>
            <li>
              <span className="font-medium text-slate-700">Resend</span>: envia el email de
              recuperacion de contraseña cuando lo solicitas.
            </li>
          </ul>
          <p>
            Ninguno de estos proveedores usa tus datos para sus propios fines; los procesan
            unicamente para prestar el servicio que el instituto contrato.
          </p>
        </Section>

        <Section title="4. Menores de edad">
          <p>
            El instituto acepta alumnos menores de edad. Si sos menor de edad, te pedimos que te
            registres con el conocimiento y la supervision de un padre, madre o tutor, quien
            puede en cualquier momento pedirnos ver, corregir o eliminar los datos de esa cuenta
            comunicandose con el instituto (ver seccion 8, Contacto).
          </p>
          <p>
            No pedimos ni almacenamos datos que no sean necesarios para dar la clase (por
            ejemplo, no pedimos direccion, documento, ni datos de pago dentro de la plataforma).
          </p>
        </Section>

        <Section title="5. Seguridad">
          <ul className="ml-5 list-disc">
            <li>Las contraseñas se guardan encriptadas, nunca en texto plano.</li>
            <li>
              Bloqueamos temporalmente una cuenta despues de varios intentos de inicio de sesion
              fallidos, para dificultar que alguien intente adivinar tu contraseña.
            </li>
            <li>Toda la comunicacion con la plataforma viaja encriptada (HTTPS).</li>
          </ul>
        </Section>

        <Section title="6. Tus derechos sobre tus datos">
          <p>
            Podes pedirnos en cualquier momento acceder a tus datos, corregirlos, o eliminar tu
            cuenta y todo lo asociado a ella (comentarios, progreso, archivos que hayas subido).
            Para eso, comunicate con el instituto (ver seccion 8, Contacto).
          </p>
        </Section>

        <Section title="7. Cambios a esta politica">
          <p>
            Si esta politica cambia de forma relevante, lo vamos a comunicar dentro de la
            plataforma antes de que entre en vigencia.
          </p>
        </Section>

        <Section title="8. Contacto">
          <p>
            {hasContact(contact)
              ? "Para cualquier consulta sobre tus datos o esta politica, comunicate con el instituto:"
              : "Para cualquier consulta sobre tus datos o esta politica, comunicate con el instituto a traves de tu profesor/a o de la administracion."}
          </p>
          {hasContact(contact) && (
            <div className="mt-2">
              <ContactDetails info={contact} />
            </div>
          )}
        </Section>
      </main>

      <InstituteFooter />
    </div>
  );
}
