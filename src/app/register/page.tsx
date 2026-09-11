"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { registerUser } from "@/lib/actions/register";
import { FormField } from "@/components/FormField";

export default function RegisterPage() {
  const [role, setRole] = useState<"STUDENT" | "TEACHER">("STUDENT");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await registerUser(formData);
      if (!result.success) {
        setError(result.error);
        return;
      }
      router.push("/login?registered=1");
    });
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-4 py-12">
      <h1 className="text-2xl font-semibold text-slate-900">Crear cuenta</h1>

      <div className="flex gap-2 rounded-lg bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setRole("STUDENT")}
          className={`flex-1 rounded-md py-2 text-sm font-medium transition ${
            role === "STUDENT" ? "bg-white text-sky-700 shadow" : "text-slate-500"
          }`}
        >
          Soy alumno
        </button>
        <button
          type="button"
          onClick={() => setRole("TEACHER")}
          className={`flex-1 rounded-md py-2 text-sm font-medium transition ${
            role === "TEACHER" ? "bg-white text-sky-700 shadow" : "text-slate-500"
          }`}
        >
          Soy profesor
        </button>
      </div>

      <form action={handleSubmit} className="flex flex-col gap-4">
        <input type="hidden" name="role" value={role} />

        <FormField label="Nombre" name="name" type="text" required />
        <FormField label="Email" name="email" type="email" required />
        <FormField label="Contraseña" name="password" type="password" required minLength={8} />

        {role === "TEACHER" && (
          <FormField label="Numero de matricula" name="matricula" type="text" required />
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={isPending}
          className="rounded-md bg-sky-600 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
        >
          {isPending ? "Creando cuenta..." : "Crear cuenta"}
        </button>
      </form>

      <p className="text-center text-sm text-slate-500">
        ¿Ya tenes cuenta?{" "}
        <Link href="/login" className="font-medium text-sky-600 hover:underline">
          Iniciar sesion
        </Link>
      </p>
    </main>
  );
}
