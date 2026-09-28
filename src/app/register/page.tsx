"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { registerUser } from "@/lib/actions/register";
import { FormField } from "@/components/FormField";
import { AuthShell } from "@/components/AuthShell";
import { buttonClass } from "@/components/ui";

export default function RegisterPage() {
  const [role, setRole] = useState<"STUDENT" | "TEACHER">("STUDENT");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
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
    <AuthShell
      title="Crear cuenta"
      subtitle="Registrate para acceder a tus clases."
      footer={
        <>
          ¿Ya tenés cuenta?{" "}
          <Link href="/login" className="font-semibold text-accent hover:underline">
            Iniciar sesión
          </Link>
        </>
      }
    >
      <div className="mb-5 flex gap-1 rounded-lg bg-slate-100 p-1" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={role === "STUDENT"}
          onClick={() => setRole("STUDENT")}
          className={`flex-1 rounded-md py-2 text-sm font-medium transition ${
            role === "STUDENT" ? "bg-surface text-accent-strong shadow-sm" : "text-slate-500"
          }`}
        >
          Soy alumno/a
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={role === "TEACHER"}
          onClick={() => setRole("TEACHER")}
          className={`flex-1 rounded-md py-2 text-sm font-medium transition ${
            role === "TEACHER" ? "bg-surface text-accent-strong shadow-sm" : "text-slate-500"
          }`}
        >
          Soy del equipo
        </button>
      </div>

      <form action={handleSubmit} className="flex flex-col gap-4">
        <input type="hidden" name="role" value={role} />

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Nombre" name="firstName" type="text" required autoComplete="given-name" value={firstName} onChange={setFirstName} />
          <FormField label="Apellido" name="lastName" type="text" required autoComplete="family-name" value={lastName} onChange={setLastName} />
        </div>
        <FormField label="Email" name="email" type="email" required autoComplete="email" value={email} onChange={setEmail} />
        <FormField
          label="Contraseña"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          hint="Mínimo 8 caracteres."
          value={password}
          onChange={setPassword}
        />

        {role === "TEACHER" && (
          <FormField
            label="Número de matrícula"
            name="matricula"
            type="text"
            required
            hint="Te lo entrega el instituto (profesores y administración)."
            value={matricula}
            onChange={setMatricula}
          />
        )}

        <label className="flex items-start gap-2 text-xs text-slate-500">
          <input
            type="checkbox"
            name="acceptPrivacy"
            required
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-accent focus:ring-brand-500"
          />
          <span>
            Acepto la{" "}
            <Link href="/privacidad" target="_blank" className="font-medium text-accent hover:underline">
              política de privacidad
            </Link>
            .
          </span>
        </label>

        {error && (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        )}

        <button type="submit" disabled={isPending} className={`${buttonClass()} w-full !py-2.5`}>
          {isPending ? "Creando cuenta…" : "Crear cuenta"}
        </button>
      </form>
    </AuthShell>
  );
}
