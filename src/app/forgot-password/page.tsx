"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { requestPasswordReset } from "@/lib/actions/passwordReset";
import { FormField } from "@/components/FormField";
import { Logo } from "@/components/Logo";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      try {
        const result = await requestPasswordReset(formData.get("email") as string);
        if (!result.success) {
          setError(result.error);
          return;
        }
        setSent(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Ocurrio un error inesperado");
      }
    });
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gradient-to-b from-sky-50 to-white px-4 py-12">
      <Logo size={48} />
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="mb-2 text-xl font-semibold text-slate-900">Recuperar contraseña</h1>

        {sent ? (
          <p className="text-sm text-slate-600">
            Si el email que ingresaste esta registrado, te enviamos un link para
            restablecer tu contraseña. Revisa tu bandeja de entrada (y la carpeta de
            spam).
          </p>
        ) : (
          <>
            <p className="mb-6 text-sm text-slate-500">
              Ingresa el email de tu cuenta y te enviaremos un link para elegir una
              contraseña nueva.
            </p>
            <form action={handleSubmit} className="flex flex-col gap-4">
              <FormField label="Email" name="email" type="email" required value={email} onChange={setEmail} />

              {error && <p className="text-sm text-red-600">{error}</p>}

              <button
                type="submit"
                disabled={isPending}
                className="mt-2 rounded-lg bg-sky-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"
              >
                {isPending ? "Enviando..." : "Enviar link de recuperacion"}
              </button>
            </form>
          </>
        )}

        <p className="mt-6 text-center text-sm text-slate-500">
          <Link href="/login" className="font-medium text-sky-600 hover:underline">
            &larr; Volver a iniciar sesion
          </Link>
        </p>
      </div>
    </main>
  );
}
