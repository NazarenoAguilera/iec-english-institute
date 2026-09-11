"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { FormField } from "@/components/FormField";

export default function LoginPage() {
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
        setError("Email o contraseña incorrectos");
        return;
      }

      router.push("/");
      router.refresh();
    });
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-4 py-12">
      <h1 className="text-2xl font-semibold text-slate-900">Iniciar sesion</h1>

      <form action={handleSubmit} className="flex flex-col gap-4">
        <FormField label="Email" name="email" type="email" required />
        <FormField label="Contraseña" name="password" type="password" required />

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={isPending}
          className="rounded-md bg-sky-600 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
        >
          {isPending ? "Ingresando..." : "Ingresar"}
        </button>
      </form>

      <p className="text-center text-sm text-slate-500">
        ¿No tenes cuenta?{" "}
        <Link href="/register" className="font-medium text-sky-600 hover:underline">
          Registrate
        </Link>
      </p>
    </main>
  );
}
