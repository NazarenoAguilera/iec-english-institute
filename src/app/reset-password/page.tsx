"use client";

import { Suspense, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { resetPassword } from "@/lib/actions/passwordReset";
import { FormField } from "@/components/FormField";
import { Logo } from "@/components/Logo";

function ResetPasswordForm() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await resetPassword(token, formData.get("password") as string);
      if (!result.success) {
        setError(result.error);
        return;
      }
      router.push("/login?reset=1");
    });
  }

  if (!token) {
    return (
      <p className="text-sm text-red-600">
        Este link de recuperacion no es valido. Pedi uno nuevo desde{" "}
        <Link href="/forgot-password" className="font-medium text-sky-600 hover:underline">
          recuperar contraseña
        </Link>
        .
      </p>
    );
  }

  return (
    <form action={handleSubmit} className="flex flex-col gap-4">
      <FormField
        label="Nueva contraseña"
        name="password"
        type="password"
        required
        minLength={8}
        value={password}
        onChange={setPassword}
      />

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={isPending}
        className="mt-2 rounded-lg bg-sky-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"
      >
        {isPending ? "Guardando..." : "Guardar nueva contraseña"}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gradient-to-b from-sky-50 to-white px-4 py-12">
      <Logo size={48} />
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="mb-6 text-xl font-semibold text-slate-900">Elegir nueva contraseña</h1>
        <Suspense fallback={null}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </main>
  );
}
