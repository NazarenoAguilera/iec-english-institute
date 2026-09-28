"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { requestPasswordReset } from "@/lib/actions/passwordReset";
import { FormField } from "@/components/FormField";
import { AuthShell } from "@/components/AuthShell";
import { buttonClass } from "@/components/ui";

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
        setError(err instanceof Error ? err.message : "Ocurrió un error inesperado");
      }
    });
  }

  return (
    <AuthShell
      title="Recuperar contraseña"
      subtitle={sent ? undefined : "Ingresá el email de tu cuenta y te enviaremos un link para elegir una contraseña nueva."}
      footer={
        <Link href="/login" className="font-semibold text-brand-600 hover:underline">
          &larr; Volver a iniciar sesión
        </Link>
      }
    >
      {sent ? (
        <p className="text-sm text-slate-600" role="status">
          Si el email que ingresaste está registrado, te enviamos un link para restablecer tu
          contraseña. Revisá tu bandeja de entrada (y la carpeta de spam).
        </p>
      ) : (
        <form action={handleSubmit} className="flex flex-col gap-4">
          <FormField label="Email" name="email" type="email" required autoComplete="email" value={email} onChange={setEmail} />

          {error && (
            <p className="text-sm text-red-600" role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={isPending} className={`${buttonClass()} w-full !py-2.5`}>
            {isPending ? "Enviando…" : "Enviar link de recuperación"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
