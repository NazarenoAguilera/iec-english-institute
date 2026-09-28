"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { changeEmail, changePassword, updateProfile } from "@/lib/actions/profile";
import { Card, buttonClass, inputClass, labelClass } from "@/components/ui";

const MIN_PASSWORD_LENGTH = 8;

function useAction() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function run(task: () => Promise<void>, success: string, onDone?: () => void) {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      try {
        await task();
        setNotice(success);
        onDone?.();
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo completar la acción");
      }
    });
  }

  return { error, notice, isPending, run };
}

function Feedback({ error, notice }: { error: string | null; notice: string | null }) {
  return (
    <>
      {error && (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
      {notice && <p className="text-sm text-emerald-700">{notice}</p>}
    </>
  );
}

function SectionCard({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card>
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {description && <p className="mt-1 max-w-xl text-sm text-slate-500">{description}</p>}
      <div className="mt-5">{children}</div>
    </Card>
  );
}

function PasswordField({
  label,
  value,
  onChange,
  autoComplete,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  hint?: React.ReactNode;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <label className={labelClass}>
      {label}
      <span className="relative block">
        <input
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          required
          className={`${inputClass} pr-20`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          className="absolute inset-y-0 right-2 my-auto h-7 rounded-md px-2 text-xs font-semibold text-accent-strong hover:bg-brand-50"
        >
          {visible ? "Ocultar" : "Mostrar"}
        </button>
      </span>
      {hint && <span className="text-xs font-normal text-slate-500">{hint}</span>}
    </label>
  );
}

export function PersonalDataForm({ firstName, lastName }: { firstName: string; lastName: string }) {
  const [first, setFirst] = useState(firstName);
  const [last, setLast] = useState(lastName);
  const { error, notice, isPending, run } = useAction();
  const unchanged = first.trim() === firstName && last.trim() === lastName;

  return (
    <SectionCard title="Datos personales" description="El nombre con el que se ve tu cuenta en la plataforma.">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => updateProfile({ firstName: first, lastName: last }), "Datos guardados.");
        }}
        className="grid gap-4 sm:grid-cols-2"
      >
        <label className={labelClass}>
          Nombre
          <input
            value={first}
            onChange={(e) => setFirst(e.target.value)}
            autoComplete="given-name"
            maxLength={100}
            required
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Apellido
          <input
            value={last}
            onChange={(e) => setLast(e.target.value)}
            autoComplete="family-name"
            maxLength={100}
            required
            className={inputClass}
          />
        </label>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button disabled={isPending || unchanged} className={buttonClass()}>
            {isPending ? "Guardando…" : "Guardar cambios"}
          </button>
          <Feedback error={error} notice={notice} />
        </div>
      </form>
    </SectionCard>
  );
}

export function EmailForm({ email }: { email: string }) {
  const [next, setNext] = useState("");
  const [password, setPassword] = useState("");
  const { error, notice, isPending, run } = useAction();

  return (
    <SectionCard
      title="Email de acceso"
      description="Es el email con el que ingresás y donde recibís el enlace para recuperar tu contraseña. Por seguridad te pedimos tu contraseña para cambiarlo."
    >
      <p className="mb-4 text-sm text-slate-600">
        Email actual: <span className="font-semibold text-slate-900">{email}</span>
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(
            () => changeEmail({ email: next, currentPassword: password }),
            "Email actualizado. Desde ahora ingresás con el nuevo.",
            () => {
              setNext("");
              setPassword("");
            }
          );
        }}
        className="grid gap-4 sm:grid-cols-2"
      >
        <label className={labelClass}>
          Email nuevo
          <input
            type="email"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            autoComplete="email"
            maxLength={200}
            required
            className={inputClass}
          />
        </label>
        <PasswordField label="Tu contraseña actual" value={password} onChange={setPassword} autoComplete="current-password" />
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button disabled={isPending || !next || !password} className={buttonClass()}>
            {isPending ? "Guardando…" : "Cambiar email"}
          </button>
          <Feedback error={error} notice={notice} />
        </div>
      </form>
    </SectionCard>
  );
}

export function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const { error, notice, isPending, run } = useAction();

  const longEnough = next.length >= MIN_PASSWORD_LENGTH;
  const matches = repeat !== "" && next === repeat;
  const ready = current !== "" && longEnough && matches;

  return (
    <SectionCard title="Contraseña" description="Elegí una contraseña que no uses en otros sitios.">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(
            () => changePassword({ currentPassword: current, newPassword: next }),
            "Contraseña actualizada.",
            () => {
              setCurrent("");
              setNext("");
              setRepeat("");
            }
          );
        }}
        className="grid gap-4 sm:grid-cols-2"
      >
        <div className="sm:col-span-2 sm:max-w-sm">
          <PasswordField label="Contraseña actual" value={current} onChange={setCurrent} autoComplete="current-password" />
        </div>
        <PasswordField
          label="Contraseña nueva"
          value={next}
          onChange={setNext}
          autoComplete="new-password"
          hint={
            <span className={next === "" ? "" : longEnough ? "text-emerald-700" : "text-amber-700"}>
              Mínimo {MIN_PASSWORD_LENGTH} caracteres.
            </span>
          }
        />
        <PasswordField
          label="Repetí la contraseña nueva"
          value={repeat}
          onChange={setRepeat}
          autoComplete="new-password"
          hint={
            repeat === "" ? undefined : (
              <span className={matches ? "text-emerald-700" : "text-amber-700"}>
                {matches ? "Coinciden." : "Todavía no coinciden."}
              </span>
            )
          }
        />
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button disabled={isPending || !ready} className={buttonClass()}>
            {isPending ? "Guardando…" : "Cambiar contraseña"}
          </button>
          <Feedback error={error} notice={notice} />
        </div>
      </form>
    </SectionCard>
  );
}
