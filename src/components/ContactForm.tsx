"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveContactInfo } from "@/lib/actions/site";
import { CONTACT_FIELDS, type ContactInfo } from "@/lib/contact";
import { Card, buttonClass, inputClass, labelClass } from "@/components/ui";

export function ContactForm({ initial }: { initial: ContactInfo }) {
  const router = useRouter();
  const [values, setValues] = useState<ContactInfo>(initial);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const unchanged = CONTACT_FIELDS.every((field) => values[field.name].trim() === initial[field.name]);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    startTransition(async () => {
      try {
        await saveContactInfo(values);
        setNotice("Datos guardados. Ya se ven en el pie de página.");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudieron guardar los datos");
      }
    });
  }

  return (
    <Card>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        {CONTACT_FIELDS.map((field) => (
          <label key={field.name} className={labelClass}>
            {field.label}
            <input
              value={values[field.name]}
              onChange={(e) => setValues((prev) => ({ ...prev, [field.name]: e.target.value }))}
              maxLength={field.maxLength}
              placeholder={field.placeholder}
              type={field.name === "email" ? "email" : "text"}
              autoComplete="off"
              className={inputClass}
            />
          </label>
        ))}

        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button disabled={isPending || unchanged} className={buttonClass()}>
            {isPending ? "Guardando…" : "Guardar datos"}
          </button>
          {error && (
            <p className="text-sm text-red-600" role="alert">
              {error}
            </p>
          )}
          {notice && <p className="text-sm text-emerald-700">{notice}</p>}
        </div>
      </form>
    </Card>
  );
}
