"use client";

import { useState, useTransition } from "react";
import { setClassCompletion } from "@/lib/actions/content";

export function ClassCompletionToggle({
  levelId,
  courseId,
  classId,
  initialCompleted,
}: {
  levelId: string;
  courseId: string;
  classId: string;
  initialCompleted: boolean;
}) {
  const [completed, setCompleted] = useState(initialCompleted);
  const [isPending, startTransition] = useTransition();

  function toggle() {
    const next = !completed;
    setCompleted(next);
    startTransition(async () => {
      try {
        await setClassCompletion(levelId, courseId, classId, next);
      } catch {
        setCompleted(!next);
      }
    });
  }

  return (
    <button
      onClick={toggle}
      disabled={isPending}
      className={`rounded-full px-4 py-2 text-sm font-semibold transition disabled:opacity-50 ${
        completed
          ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
          : "bg-brand-600 text-white hover:bg-brand-700"
      }`}
    >
      {completed ? "✓ Clase completada" : "Marcar como completada"}
    </button>
  );
}
