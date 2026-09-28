import type { EventType } from "@prisma/client";
import { buildMonthGrid, dateKey, sameDay } from "@/lib/dates";
import { EVENT_TYPE_CHIP, EVENT_TYPE_DOT, EVENT_TYPE_LABEL, eventsOnDay, isNonClassType } from "@/lib/events";

const HEADERS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const MAX_CHIPS = 3;

type GridEvent = { id: string; title: string; type: EventType; date: Date; endDate: Date | null };

export function CalendarGrid({
  year,
  month,
  events,
  today,
}: {
  year: number;
  month: number;
  events: GridEvent[];
  today: Date;
}) {
  const weeks = buildMonthGrid(year, month);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-surface shadow-sm">
      <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/80 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">
        {HEADERS.map((header) => (
          <div key={header} className="py-2.5">
            {header}
          </div>
        ))}
      </div>

      {weeks.map((week, weekIndex) => (
        <div key={weekIndex} className="grid grid-cols-7 border-b border-slate-100 last:border-b-0">
          {week.map((day, dayIndex) => {
            if (!day) {
              return <div key={dayIndex} className="min-h-16 border-r border-slate-100 bg-slate-50/50 last:border-r-0 sm:min-h-28" />;
            }

            const dayEvents = eventsOnDay(events, day);
            const closed = dayEvents.some((e) => isNonClassType(e.type));
            const isToday = sameDay(day, today);
            const shown = dayEvents.slice(0, MAX_CHIPS);
            const hidden = dayEvents.length - shown.length;

            return (
              <div
                key={dateKey(day)}
                className={`min-h-16 border-r border-slate-100 p-1 last:border-r-0 sm:min-h-28 sm:p-1.5 ${
                  closed ? "bg-slate-50" : "bg-surface"
                }`}
              >
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                    isToday ? "bg-brand-600 text-white" : "text-slate-600"
                  }`}
                >
                  {day.getUTCDate()}
                </span>

                <div className="mt-1 hidden flex-col gap-1 sm:flex">
                  {shown.map((event) => (
                    <span
                      key={event.id}
                      title={`${EVENT_TYPE_LABEL[event.type]}: ${event.title}`}
                      className={`truncate rounded px-1.5 py-0.5 text-[11px] font-medium leading-tight ${EVENT_TYPE_CHIP[event.type]}`}
                    >
                      {event.title}
                    </span>
                  ))}
                  {hidden > 0 && <span className="px-1 text-[11px] font-medium text-slate-500">+{hidden} más</span>}
                </div>

                <div className="mt-1 flex flex-wrap gap-0.5 sm:hidden">
                  {dayEvents.map((event) => (
                    <span key={event.id} className={`h-1.5 w-1.5 rounded-full ${EVENT_TYPE_DOT[event.type]}`} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
