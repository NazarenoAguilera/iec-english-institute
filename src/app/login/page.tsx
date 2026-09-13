"use client";

import { Suspense, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { FormField } from "@/components/FormField";
import { Logo } from "@/components/Logo";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";

const MAX_FAILED_ATTEMPTS = 5;

function LoginNotice() {
  const params = useSearchParams();
  if (params.get("reset") === "1") {
    return (
      <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
        Tu contraseña se actualizo. Ya podes iniciar sesion.
      </p>
    );
  }
  if (params.get("registered") === "1") {
    return (
      <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
        Tu cuenta se creo con exito. Ya podes iniciar sesion.
      </p>
    );
  }
  return null;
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
            ? `Tu cuenta se bloqueo temporalmente por ${MAX_FAILED_ATTEMPTS} intentos fallidos. Intenta de nuevo en unos minutos.`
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
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gradient-to-b from-sky-50 to-white px-4 py-12">
      <Logo size={48} />
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="mb-6 text-xl font-semibold text-slate-900">Iniciar sesion</h1>

        <Suspense fallback={null}>
          <LoginNotice />
        </Suspense>

        <form action={handleSubmit} className="flex flex-col gap-4">
          <FormField label="Email" name="email" type="email" required value={email} onChange={setEmail} />
          <FormField
            label="Contraseña"
            name="password"
            type="password"
            required
            value={password}
            onChange={setPassword}
          />

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="-mt-2 text-right">
            <Link href="/forgot-password" className="text-xs font-medium text-sky-600 hover:underline">
              ¿Olvidaste tu contraseña?
            </Link>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="mt-2 rounded-lg bg-sky-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"
          >
            {isPending ? "Ingresando..." : "Ingresar"}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200" />
          O
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <GoogleSignInButton />

        <p className="mt-6 text-center text-sm text-slate-500">
          ¿No tenes cuenta?{" "}
          <Link href="/register" className="font-medium text-sky-600 hover:underline">
            Registrate
          </Link>
        </p>
      </div>
    </main>
  );
}
