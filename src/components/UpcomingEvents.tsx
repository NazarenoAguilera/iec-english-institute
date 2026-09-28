import Link from "next/link";
import { addDays, capitalizeFirst, formatDateEs, todayArgentina } from "@/lib/dates";
import { getVisibleEvents } from "@/lib/eventQueries";
import { EVENT_TYPE_LABEL, EVENT_TYPE_TONE, isNotifiableType } from "@/lib/events";
import type { Actor } from "@/lib/permissions";
import { Badge, Card, EmptyState, SectionTitle } from "@/components/ui";

const HORIZON_DAYS = 45;
const MAX_ITEMS = 5;

export async function UpcomingEvents({ user }: { user: Actor & { id: string } }) {
  const today = todayArgentina();
  const events = await getVisibleEvents(user, today, addDays(today, HORIZON_DAYS));
  const upcoming = events.filter((e) => isNotifiableType(e.type)).slice(0, MAX_ITEMS);

  return (
    <section className="mb-10">
      <SectionTitle
        action={
          <Link href="/lobby/calendario" className="text-sm font-medium text-brand-600 hover:underline">
            Ver calendario
          </Link>
        }
      >
        Próximas fechas
      </SectionTitle>
      {upcoming.length > 0 ? (
        <Card padded={false} className="divide-y divide-slate-100">
          {upcoming.map((event) => (
            <Link
              key={event.id}
              href="/lobby/calendario"
              className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 transition first:rounded-t-2xl last:rounded-b-2xl hover:bg-slate-50"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Badge tone={EVENT_TYPE_TONE[event.type]}>{EVENT_TYPE_LABEL[event.type]}</Badge>
                <span className="truncate text-sm font-medium text-slate-800">{event.title}</span>
              </div>
              <span className="text-sm text-slate-500">{capitalizeFirst(formatDateEs(event.date))}</span>
            </Link>
          ))}
        </Card>
      ) : (
        <EmptyState icon="calendar" title="No hay fechas importantes en las próximas semanas" />
      )}
    </section>
  );
}
