"use client";

import { Suspense, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { resetPassword } from "@/lib/actions/passwordReset";
import { FormField } from "@/components/FormField";
import { AuthShell } from "@/components/AuthShell";
import { buttonClass } from "@/components/ui";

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
      <p className="text-sm text-red-600" role="alert">
        Este link de recuperación no es válido. Pedí uno nuevo desde{" "}
        <Link href="/forgot-password" className="font-medium text-brand-600 hover:underline">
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
        autoComplete="new-password"
        hint="Mínimo 8 caracteres."
        value={password}
        onChange={setPassword}
      />

      {error && (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      <button type="submit" disabled={isPending} className={`${buttonClass()} w-full !py-2.5`}>
        {isPending ? "Guardando…" : "Guardar nueva contraseña"}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthShell title="Elegir nueva contraseña">
      <Suspense fallback={null}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
