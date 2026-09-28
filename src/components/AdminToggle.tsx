"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setUserAdmin } from "@/lib/actions/admin";

export function AdminToggle({ userId, isAdmin, name }: { userId: string; isAdmin: boolean; name: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        role="switch"
        aria-checked={isAdmin}
        aria-label={`Permisos de administración de ${name}`}
        disabled={isPending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            try {
              await setUserAdmin(userId, !isAdmin);
              router.refresh();
            } catch (err) {
              setError(err instanceof Error ? err.message : "No se pudo cambiar el permiso");
            }
          });
        }}
        className={`relative h-6 w-11 rounded-full transition disabled:opacity-50 ${
          isAdmin ? "bg-brand-600" : "bg-slate-300"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow transition-all ${
            isAdmin ? "left-[22px]" : "left-0.5"
          }`}
        />
      </button>
      {error && <p className="max-w-48 text-right text-xs text-red-600">{error}</p>}
    </div>
  );
}
