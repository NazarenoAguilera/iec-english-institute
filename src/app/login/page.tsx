"use client";

import { Suspense, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { FormField } from "@/components/FormField";
import { AuthShell } from "@/components/AuthShell";
import { buttonClass } from "@/components/ui";

const MAX_FAILED_ATTEMPTS = 5;

function LoginNotice() {
  const params = useSearchParams();
  const message =
    params.get("reset") === "1"
      ? "Tu contraseña se actualizó. Ya podés iniciar sesión."
      : params.get("registered") === "1"
        ? "Tu cuenta se creó con éxito. Ya podés iniciar sesión."
        : null;

  if (!message) return null;
  return (
    <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700" role="status">
      {message}
    </p>
  );
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await signIn("credentials", {
        email: formData.get("email"),
        password: formData.get("password"),
        redirect: false,
      });

      if (!result || result.error) {
        setError(
          result?.code === "account_locked"
            ? `Tu cuenta se bloqueó temporalmente por ${MAX_FAILED_ATTEMPTS} intentos fallidos. Intentá de nuevo en unos minutos.`
            : "Email o contraseña incorrectos"
        );
        setPassword("");
        return;
      }

      router.push("/");
      router.refresh();
    });
  }

  return (
    <AuthShell
      title="Iniciar sesión"
      subtitle="Ingresá con tu cuenta del instituto."
      footer={
        <>
          ¿No tenés cuenta?{" "}
          <Link href="/register" className="font-semibold text-brand-600 hover:underline">
            Registrate
          </Link>
        </>
      }
    >
      <Suspense fallback={null}>
        <LoginNotice />
      </Suspense>

      <form action={handleSubmit} className="flex flex-col gap-4">
        <FormField label="Email" name="email" type="email" required autoComplete="email" value={email} onChange={setEmail} />
        <FormField
          label="Contraseña"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
        />

        {error && (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        )}

        <div className="-mt-1 text-right">
          <Link href="/forgot-password" className="text-xs font-medium text-brand-600 hover:underline">
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        <button type="submit" disabled={isPending} className={`${buttonClass()} w-full !py-2.5`}>
          {isPending ? "Ingresando…" : "Ingresar"}
        </button>
      </form>
    </AuthShell>
  );
}
