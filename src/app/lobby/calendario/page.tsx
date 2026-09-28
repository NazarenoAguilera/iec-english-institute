import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { currentYear } from "@/lib/access";
import { isAdmin, isStaff } from "@/lib/permissions";
import {
  capitalizeFirst,
  dateKey,
  formatMonthEs,
  monthParam,
  parseMonthParam,
  shiftMonth,
  todayArgentina,
} from "@/lib/dates";
import { getVisibleEvents } from "@/lib/eventQueries";
import { EVENT_TYPE_LABEL, EVENT_TYPE_TONE, EVENT_TYPES } from "@/lib/events";
import { CalendarGrid } from "@/components/CalendarGrid";
import { EventForm, type ScopeOption } from "@/components/EventForm";
import { EventItem } from "@/components/EventItem";
import { Icon } from "@/components/Icon";
import { Badge, Card, EmptyState, PageHeader, SectionTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Calendario · IEC English Institute" };

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { mes } = await searchParams;
  const today = todayArgentina();
  const { year, month } = parseMonthParam(mes) ?? {
    year: today.getUTCFullYear(),
    month: today.getUTCMonth(),
  };

  const from = new Date(Date.UTC(year, month, 1));
  const to = new Date(Date.UTC(year, month + 1, 0));
  const staff = isStaff(user);
  const admin = isAdmin(user);

  const events = await getVisibleEvents(user, from, to);

  let scopes: ScopeOption[] = [];
  if (staff) {
    const [levels, groups] = await Promise.all([
      admin ? prisma.level.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true } }) : Promise.resolve([]),
      prisma.group.findMany({
        where: { year: currentYear(), ...(admin ? {} : { teacherId: user.id }) },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
    ]);
    scopes = [
      ...(admin ? [{ value: "institute", label: "Todo el instituto" }] : []),
      ...levels.map((l) => ({ value: `level:${l.id}`, label: `Nivel: ${l.name}` })),
      ...groups.map((g) => ({ value: `group:${g.id}`, label: `Grupo: ${g.name}` })),
    ];
  }

  const previous = shiftMonth(year, month, -1);
  const next = shiftMonth(year, month, 1);
  const isCurrentMonth = year === today.getUTCFullYear() && month === today.getUTCMonth();

  const items = events.map((event) => {
    const scopeLabel = event.group
      ? `Grupo ${event.group.name}`
      : event.level
        ? `Nivel ${event.level.name}${event.matchWeekday ? " · según día de cursada" : ""}`
        : "Todo el instituto";
    return {
      id: event.id,
      title: event.title,
      type: event.type,
      date: dateKey(event.date),
      endDate: event.endDate ? dateKey(event.endDate) : null,
      description: event.description,
      scopeLabel,
      scopeValue: event.group ? `group:${event.group.id}` : event.level ? `level:${event.level.id}` : "institute",
      matchWeekday: event.matchWeekday,
      canManage: admin || (event.group !== null && event.group.teacherId === user.id),
    };
  });

  const navLink =
    "inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-50";

  return (
    <>
      <PageHeader
        title="Calendario"
        description="Exámenes, trabajos prácticos, conferencias y días sin clases que te corresponden."
        actions={
          <>
            <Link href={`/lobby/calendario?mes=${monthParam(previous.year, previous.month)}`} className={navLink} aria-label="Mes anterior">
              <Icon name="chevronLeft" className="h-4 w-4" />
            </Link>
            <span className="min-w-40 text-center text-sm font-semibold text-slate-800">
              {capitalizeFirst(formatMonthEs(year, month))}
            </span>
            <Link href={`/lobby/calendario?mes=${monthParam(next.year, next.month)}`} className={navLink} aria-label="Mes siguiente">
              <Icon name="chevronRight" className="h-4 w-4" />
            </Link>
            {!isCurrentMonth && (
              <Link href="/lobby/calendario" className="text-sm font-medium text-brand-600 hover:underline">
                Hoy
              </Link>
            )}
          </>
        }
      />

      <CalendarGrid year={year} month={month} events={events} today={today} />

      <div className="mt-4 flex flex-wrap gap-2">
        {EVENT_TYPES.map((type) => (
          <Badge key={type} tone={EVENT_TYPE_TONE[type]}>
            {EVENT_TYPE_LABEL[type]}
          </Badge>
        ))}
      </div>

      <section className="mt-10">
        <SectionTitle>Eventos de {formatMonthEs(year, month)}</SectionTitle>
        {items.length > 0 ? (
          <div className="flex flex-col gap-2">
            {items.map((item) => (
              <EventItem
                key={item.id}
                event={item}
                canManage={item.canManage}
                canNonClass={admin}
                scopes={scopes}
              />
            ))}
          </div>
        ) : (
          <EmptyState icon="calendar" title="No hay eventos este mes" description="Cuando se cargue una fecha importante, la vas a ver acá." />
        )}
      </section>

      {staff && (
        <section className="mt-10">
          <SectionTitle>Agregar evento</SectionTitle>
          {scopes.length > 0 ? (
            <Card className="max-w-3xl">
              <EventForm scopes={scopes} canNonClass={admin} defaultDate={isCurrentMonth ? dateKey(today) : dateKey(from)} />
            </Card>
          ) : (
            <EmptyState
              icon="calendar"
              title="Todavía no tenés grupos"
              description="Los profesores cargan fechas en sus propios grupos. Creá un grupo o pedile a la administración que te asigne uno."
            />
          )}
        </section>
      )}
    </>
  );
}
