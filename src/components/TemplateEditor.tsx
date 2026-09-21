"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { resetTemplate, saveTemplate, sendTestNotice } from "@/lib/actions/notices";
import { Badge, Card, buttonClass, inputClass } from "@/components/ui";

export function TemplateEditor({
  templateKey,
  title,
  schedule,
  initialBody,
  defaultBody,
  customized,
  maxLength,
}: {
  templateKey: string;
  title: string;
  schedule: string;
  initialBody: string;
  defaultBody: string;
  customized: boolean;
  maxLength: number;
}) {
  const router = useRouter();
  const [body, setBody] = useState(initialBody);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function run(task: () => Promise<string | void>) {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      try {
        const message = await task();
        if (message) setNotice(message);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo completar la acción");
      }
    });
  }

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-slate-900">{title}</h3>
          <p className="mt-0.5 text-sm text-slate-500">{schedule}</p>
        </div>
        <Badge tone={customized ? "sky" : "slate"}>{customized ? "Texto personalizado" : "Texto original"}</Badge>
      </div>

      <label className="mt-4 block text-sm font-medium text-slate-700">
        Mensaje que reciben los alumnos
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          maxLength={maxLength}
          className={`${inputClass} mt-1.5`}
        />
      </label>
      <p className="mt-1 text-xs text-slate-400">
        {body.length}/{maxLength} caracteres. Podés escribir <code className="rounded bg-slate-100 px-1">{"{mes}"}</code>{" "}
        y se reemplaza por el mes (por ejemplo &ldquo;octubre&rdquo;).
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          disabled={isPending || body.trim() === initialBody.trim()}
          onClick={() => run(async () => { await saveTemplate(templateKey, body); return "Texto guardado."; })}
          className={buttonClass()}
        >
          Guardar texto
        </button>
        <button
          disabled={isPending}
          onClick={() =>
            run(async () => {
              await sendTestNotice(templateKey, body);
              return "Te enviamos una prueba: mirala en la campanita.";
            })
          }
          className={buttonClass("secondary")}
        >
          Enviarme una prueba
        </button>
        {customized && (
          <button
            disabled={isPending}
            onClick={() =>
              run(async () => {
                await resetTemplate(templateKey);
                setBody(defaultBody);
                return "Se restauró el texto original.";
              })
            }
            className={buttonClass("ghost")}
          >
            Restaurar texto original
          </button>
        )}
      </div>

      {error && (
        <p className="mt-3 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
      {notice && <p className="mt-3 text-sm text-emerald-700">{notice}</p>}
    </Card>
  );
}
