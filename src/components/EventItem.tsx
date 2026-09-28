"use client";

import { useState } from "react";
import type { EventType } from "@prisma/client";
import { deleteEvent } from "@/lib/actions/events";
import { EVENT_TYPE_LABEL, EVENT_TYPE_TONE } from "@/lib/events";
import { formatDateShort } from "@/lib/dates";
import { Badge } from "@/components/ui";
import { DeleteButton } from "@/components/DeleteButton";
import { EventForm, type ScopeOption } from "@/components/EventForm";

export type EventItemData = {
  id: string;
  title: string;
  type: EventType;
  /** YYYY-MM-DD */
  date: string;
  endDate: string | null;
  description: string | null;
  scopeLabel: string;
  scopeValue: string;
  matchWeekday: boolean;
};

export function EventItem({
  event,
  canManage,
  canNonClass,
  nonClassOnly = false,
  scopes,
}: {
  event: EventItemData;
  canManage: boolean;
  canNonClass: boolean;
  nonClassOnly?: boolean;
  scopes: ScopeOption[];
}) {
  const [editing, setEditing] = useState(false);

  const start = new Date(`${event.date}T00:00:00.000Z`);
  const end = event.endDate ? new Date(`${event.endDate}T00:00:00.000Z`) : null;
  const when = end ? `${formatDateShort(start)} al ${formatDateShort(end)}` : formatDateShort(start);

  if (editing) {
    return (
      <div className="rounded-2xl border border-brand-200 bg-surface p-5 shadow-sm">
        <EventForm
          scopes={scopes}
          canNonClass={canNonClass}
          nonClassOnly={nonClassOnly}
          eventId={event.id}
          initial={{
            title: event.title,
            type: event.type,
            date: event.date,
            endDate: event.endDate ?? "",
            scope: event.scopeValue,
            matchWeekday: event.matchWeekday,
            description: event.description ?? "",
          }}
          onDone={() => setEditing(false)}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-surface p-4 shadow-sm sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={EVENT_TYPE_TONE[event.type]}>{EVENT_TYPE_LABEL[event.type]}</Badge>
          <p className="font-medium text-slate-900">{event.title}</p>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          {when} · {event.scopeLabel}
        </p>
        {event.description && <p className="mt-1.5 text-sm text-slate-600">{event.description}</p>}
      </div>
      {canManage && (
        <div className="flex shrink-0 gap-3">
          <button onClick={() => setEditing(true)} className="text-xs font-medium text-accent hover:underline">
            Editar
          </button>
          <DeleteButton
            action={deleteEvent.bind(null, event.id)}
            confirmMessage={`¿Eliminar "${event.title}" del calendario?`}
          />
        </div>
      )}
    </div>
  );
}
