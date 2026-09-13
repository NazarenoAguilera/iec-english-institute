"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { registerUser } from "@/lib/actions/register";
import { FormField } from "@/components/FormField";
import { Logo } from "@/components/Logo";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";

export default function RegisterPage() {
  const [role, setRole] = useState<"STUDENT" | "TEACHER">("STUDENT");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [matricula, setMatricula] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await registerUser(formData);
      if (!result.success) {
        setError(result.error);
        setPassword("");
        return;
      }
      router.push("/login?registered=1");
    });
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gradient-to-b from-sky-50 to-white px-4 py-12">
      <Logo size={48} />
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="mb-6 text-xl font-semibold text-slate-900">Crear cuenta</h1>

        <div className="mb-5 flex gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setRole("STUDENT")}
            className={`flex-1 rounded-md py-2 text-sm font-medium transition ${
              role === "STUDENT" ? "bg-white text-sky-700 shadow-sm" : "text-slate-500"
            }`}
          >
            Soy alumno
          </button>
          <button
            type="button"
            onClick={() => setRole("TEACHER")}
            className={`flex-1 rounded-md py-2 text-sm font-medium transition ${
              role === "TEACHER" ? "bg-white text-sky-700 shadow-sm" : "text-slate-500"
            }`}
          >
            Soy profesor
          </button>
        </div>

        <form action={handleSubmit} className="flex flex-col gap-4">
          <input type="hidden" name="role" value={role} />

          <FormField label="Nombre" name="name" type="text" required value={name} onChange={setName} />
          <FormField label="Email" name="email" type="email" required value={email} onChange={setEmail} />
          <FormField
            label="Contraseña"
            name="password"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={setPassword}
          />

          {role === "TEACHER" && (
            <FormField
              label="Numero de matricula"
              name="matricula"
              type="text"
              required
              value={matricula}
              onChange={setMatricula}
            />
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={isPending}
            className="mt-2 rounded-lg bg-sky-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"
          >
            {isPending ? "Creando cuenta..." : "Crear cuenta"}
          </button>
        </form>

        {role === "STUDENT" && (
          <>
            <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
              <div className="h-px flex-1 bg-slate-200" />
              O
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <GoogleSignInButton />
          </>
        )}

        <p className="mt-6 text-center text-sm text-slate-500">
          ¿Ya tenes cuenta?{" "}
          <Link href="/login" className="font-medium text-sky-600 hover:underline">
            Iniciar sesion
          </Link>
        </p>
      </div>

      <p className="max-w-md text-center text-xs text-slate-400">
        IEC English Institute es una plataforma educativa. Tus datos se usan
        unicamente para gestionar tus clases. Si sos menor de edad, te
        recomendamos registrarte con la supervision de un padre, madre o tutor.
        Mas info en nuestra{" "}
        <Link href="/privacidad" className="underline hover:text-slate-600">
          politica de privacidad
        </Link>
        .
      </p>
    </main>
  );
}
