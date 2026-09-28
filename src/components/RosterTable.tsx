"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  linkStudentAccount,
  removeEnrollment,
  setEnrollmentStatus,
  unlinkStudentAccount,
  updateStudentName,
} from "@/lib/actions/groups";
import { normalizeName } from "@/lib/names";
import { Avatar, Badge, buttonClass, inputClass } from "@/components/ui";
import { DeleteButton } from "@/components/DeleteButton";

export type RosterRow = {
  enrollmentId: string;
  studentId: string;
  firstName: string;
  lastName: string;
  status: "ACTIVE" | "DROPPED";
  account: { id: string; email: string } | null;
};

type Account = { id: string; name: string; email: string };

export function RosterTable({
  rows,
  accounts,
  canManage,
  isAdmin,
}: {
  rows: RosterRow[];
  accounts: Account[];
  canManage: boolean;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<RosterRow | null>(null);
  const [linking, setLinking] = useState<RosterRow | null>(null);

  function run(task: () => Promise<void>) {
    setError(null);
    startTransition(async () => {
      try {
        await task();
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo completar la acción");
      }
    });
  }

  return (
    <div>
      {error && (
        <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wider text-slate-500">
              <th className="w-12 px-4 py-3 font-semibold">#</th>
              <th className="px-4 py-3 font-semibold">Alumno</th>
              <th className="px-4 py-3 font-semibold">Cuenta</th>
              <th className="px-4 py-3 font-semibold">Estado</th>
              {canManage && <th className="px-4 py-3 text-right font-semibold">Acciones</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row, index) => {
              const dropped = row.status === "DROPPED";
              return (
                <tr key={row.enrollmentId} className={dropped ? "bg-amber-50/70" : ""}>
                  <td className="px-4 py-3 text-slate-400">{index + 1}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={`${row.firstName} ${row.lastName}`} size="sm" />
                      <span className={`font-medium ${dropped ? "text-slate-500" : "text-slate-800"}`}>
                        {row.lastName}, {row.firstName}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {row.account ? (
                      <span className="text-slate-600">{row.account.email}</span>
                    ) : (
                      <Badge tone="slate">Sin cuenta</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {dropped ? <Badge tone="amber">Baja</Badge> : <Badge tone="emerald">Activo</Badge>}
                  </td>
                  {canManage && (
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-x-3 gap-y-1 text-xs font-medium">
                        <button onClick={() => setEditing(row)} className="text-brand-600 hover:underline">
                          Editar nombre
                        </button>
                        {row.account ? (
                          <button
                            disabled={isPending}
                            onClick={() => run(() => unlinkStudentAccount(row.studentId))}
                            className="text-slate-500 hover:underline"
                          >
                            Desvincular cuenta
                          </button>
                        ) : (
                          <button onClick={() => setLinking(row)} className="text-brand-600 hover:underline">
                            Vincular cuenta
                          </button>
                        )}
                        <button
                          disabled={isPending}
                          onClick={() =>
                            run(() => setEnrollmentStatus(row.enrollmentId, dropped ? "ACTIVE" : "DROPPED"))
                          }
                          className={dropped ? "text-emerald-700 hover:underline" : "text-amber-700 hover:underline"}
                        >
                          {dropped ? "Reactivar" : "Dar de baja"}
                        </button>
                        {isAdmin && (
                          <DeleteButton
                            label="Quitar"
                            action={removeEnrollment.bind(null, row.enrollmentId)}
                            confirmMessage={`¿Quitar a ${row.firstName} ${row.lastName} de este grupo? Se pierde su historial en el grupo. Para un alumno que dejó de cursar, usá "Dar de baja".`}
                          />
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {editing && (
        <EditNameDialog
          row={editing}
          onClose={() => setEditing(null)}
          onSave={(first, last) =>
            run(async () => {
              await updateStudentName(editing.studentId, first, last);
              setEditing(null);
            })
          }
          pending={isPending}
        />
      )}
      {linking && (
        <LinkAccountDialog
          row={linking}
          accounts={accounts}
          onClose={() => setLinking(null)}
          onPick={(userId) =>
            run(async () => {
              await linkStudentAccount(linking.studentId, userId);
              setLinking(null);
            })
          }
          pending={isPending}
        />
      )}
    </div>
  );
}

function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 className="mb-4 text-base font-semibold text-slate-900">{title}</h2>
        {children}
      </div>
    </div>
  );
}

function EditNameDialog({
  row,
  onClose,
  onSave,
  pending,
}: {
  row: RosterRow;
  onClose: () => void;
  onSave: (firstName: string, lastName: string) => void;
  pending: boolean;
}) {
  const [firstName, setFirstName] = useState(row.firstName);
  const [lastName, setLastName] = useState(row.lastName);

  return (
    <Dialog title="Editar nombre del alumno" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(firstName, lastName);
        }}
        className="flex flex-col gap-3"
      >
        <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
          Apellido
          <input value={lastName} onChange={(e) => setLastName(e.target.value)} required className={inputClass} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
          Nombre
          <input value={firstName} onChange={(e) => setFirstName(e.target.value)} required className={inputClass} />
        </label>
        <div className="mt-2 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={buttonClass("secondary")}>
            Cancelar
          </button>
          <button type="submit" disabled={pending} className={buttonClass()}>
            Guardar
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function LinkAccountDialog({
  row,
  accounts,
  onClose,
  onPick,
  pending,
}: {
  row: RosterRow;
  accounts: Account[];
  onClose: () => void;
  onPick: (userId: string) => void;
  pending: boolean;
}) {
  const [query, setQuery] = useState("");
  const last = normalizeName(row.lastName);
  const needle = normalizeName(query);

  const suggested = accounts.filter((a) => normalizeName(a.name).includes(last));
  const visible = needle
    ? accounts.filter((a) => normalizeName(`${a.name} ${a.email}`).includes(needle))
    : suggested;

  return (
    <Dialog title={`Vincular cuenta de ${row.firstName} ${row.lastName}`} onClose={onClose}>
      <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
        Buscar cuenta de alumno
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Nombre o email"
          className={inputClass}
        />
      </label>
      {!needle && (
        <p className="mt-2 text-xs text-slate-500">
          {suggested.length > 0
            ? "Cuentas con un apellido parecido:"
            : "No hay cuentas con un apellido parecido. Probá buscando por email."}
        </p>
      )}
      <ul className="mt-3 flex max-h-64 flex-col gap-2 overflow-y-auto">
        {visible.slice(0, 20).map((account) => (
          <li
            key={account.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-800">{account.name}</p>
              <p className="truncate text-xs text-slate-500">{account.email}</p>
            </div>
            <button disabled={pending} onClick={() => onPick(account.id)} className={buttonClass("secondary", "sm")}>
              Vincular
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex justify-end">
        <button onClick={onClose} className={buttonClass("secondary")}>
          Cerrar
        </button>
      </div>
    </Dialog>
  );
}
