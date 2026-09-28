"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  addStudentToGroup,
  addStudentsBulk,
  enrollAccount,
  enrollExistingStudent,
  type BulkResult,
} from "@/lib/actions/groups";
import { normalizeName } from "@/lib/names";
import { buttonClass, inputClass, labelClass } from "@/components/ui";

type Tab = "new" | "bulk" | "existing";

const TABS: { id: Tab; label: string }[] = [
  { id: "new", label: "Alumno nuevo" },
  { id: "bulk", label: "Pegar lista" },
  { id: "existing", label: "Ya cargado o con cuenta" },
];

export function AddStudentPanel({
  groupId,
  existingStudents,
  accounts,
}: {
  groupId: string;
  existingStudents: { id: string; name: string }[];
  accounts: { id: string; name: string; email: string }[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("new");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [bulkText, setBulkText] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [bulkResult, setBulkResult] = useState<BulkResult | null>(null);
  const [isPending, startTransition] = useTransition();

  function run(task: () => Promise<void>) {
    setError(null);
    setNotice(null);
    setBulkResult(null);
    startTransition(async () => {
      try {
        await task();
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo completar la acción");
      }
    });
  }

  const needle = normalizeName(query);
  const matches = needle
    ? [
        ...existingStudents
          .filter((s) => normalizeName(s.name).includes(needle))
          .map((s) => ({ key: `s-${s.id}`, label: s.name, hint: "Ya cargado en otro grupo", kind: "student" as const, id: s.id })),
        ...accounts
          .filter((a) => normalizeName(`${a.name} ${a.email}`).includes(needle))
          .map((a) => ({ key: `a-${a.id}`, label: a.name, hint: `Cuenta · ${a.email}`, kind: "account" as const, id: a.id })),
      ].slice(0, 8)
    : [];

  return (
    <div className="rounded-2xl border border-slate-200 bg-surface shadow-sm">
      <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-slate-100 px-3 pt-3">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`whitespace-nowrap rounded-t-lg px-3.5 py-2 text-sm font-medium transition ${
              tab === t.id
                ? "border-b-2 border-brand-600 text-accent-strong"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-5">
        {tab === "new" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                await addStudentToGroup(groupId, firstName, lastName);
                setFirstName("");
                setLastName("");
                setNotice("Alumno agregado a la lista.");
              });
            }}
            className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          >
            <label className={labelClass}>
              Apellido
              <input value={lastName} onChange={(e) => setLastName(e.target.value)} required className={inputClass} />
            </label>
            <label className={labelClass}>
              Nombre
              <input value={firstName} onChange={(e) => setFirstName(e.target.value)} required className={inputClass} />
            </label>
            <button type="submit" disabled={isPending} className={buttonClass()}>
              Agregar
            </button>
          </form>
        )}

        {tab === "bulk" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setError(null);
              setNotice(null);
              startTransition(async () => {
                try {
                  const result = await addStudentsBulk(groupId, bulkText);
                  setBulkResult(result);
                  setBulkText("");
                  router.refresh();
                } catch (err) {
                  setError(err instanceof Error ? err.message : "No se pudo cargar la lista");
                }
              });
            }}
            className="flex flex-col gap-3"
          >
            <label className={labelClass}>
              Un alumno por línea, con el formato Apellido, Nombre
              <textarea
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                rows={6}
                placeholder={"Campanello, Julieta\nFioquetti, Noelia\nMercado, Victoria"}
                className={`${inputClass} font-mono`}
              />
            </label>
            <p className="text-xs text-slate-500">
              También podés copiar las dos columnas (apellidos y nombres) directo desde tu planilla.
              Si un alumno ya existe en otro grupo, se reutiliza en lugar de duplicarlo.
            </p>
            <div>
              <button type="submit" disabled={isPending || !bulkText.trim()} className={buttonClass()}>
                {isPending ? "Cargando…" : "Cargar lista"}
              </button>
            </div>
          </form>
        )}

        {tab === "existing" && (
          <div className="flex flex-col gap-3">
            <label className={labelClass}>
              Buscar por nombre o email
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Empezá a escribir…"
                className={inputClass}
              />
            </label>
            {needle && matches.length === 0 && (
              <p className="text-sm text-slate-500">No encontramos coincidencias.</p>
            )}
            <ul className="flex flex-col gap-2">
              {matches.map((m) => (
                <li
                  key={m.key}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">{m.label}</p>
                    <p className="truncate text-xs text-slate-500">{m.hint}</p>
                  </div>
                  <button
                    disabled={isPending}
                    onClick={() =>
                      run(async () => {
                        if (m.kind === "student") await enrollExistingStudent(groupId, m.id);
                        else await enrollAccount(groupId, m.id);
                        setQuery("");
                        setNotice(`${m.label} se sumó al grupo.`);
                      })
                    }
                    className={buttonClass("secondary", "sm")}
                  >
                    Sumar al grupo
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        {notice && <p className="mt-3 text-sm text-emerald-700">{notice}</p>}
        {bulkResult && (
          <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
            <p>
              <strong>{bulkResult.added}</strong> alumnos nuevos
              {bulkResult.reused > 0 && (
                <>
                  , <strong>{bulkResult.reused}</strong> ya existentes sumados al grupo
                </>
              )}
              .
            </p>
            {bulkResult.skipped.length > 0 && (
              <div className="mt-2">
                <p className="font-medium text-amber-700">No se cargaron:</p>
                <ul className="mt-1 list-disc pl-5 text-slate-600">
                  {bulkResult.skipped.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
