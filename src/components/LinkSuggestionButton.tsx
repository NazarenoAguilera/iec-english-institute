"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { linkStudentAccount } from "@/lib/actions/groups";
import { buttonClass } from "@/components/ui";

export function LinkSuggestionButton({
  studentId,
  userId,
  label,
}: {
  studentId: string;
  userId: string;
  label: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <button
        disabled={isPending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            try {
              await linkStudentAccount(studentId, userId);
              router.refresh();
            } catch (err) {
              setError(err instanceof Error ? err.message : "No se pudo vincular");
            }
          });
        }}
        className={buttonClass("secondary", "sm")}
      >
        {isPending ? "Vinculando…" : label}
      </button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
