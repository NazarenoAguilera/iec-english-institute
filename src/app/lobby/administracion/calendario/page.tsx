import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { currentYear } from "@/lib/access";
import { isAdmin } from "@/lib/permissions";
import { dateKey } from "@/lib/dates";
import { AcademicYearForm } from "@/components/AcademicYearForm";
import { EventForm } from "@/components/EventForm";
import { EventItem } from "@/components/EventItem";
import { Card, EmptyState, PageHeader, SectionTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Calendario lectivo · IEC English Institute" };

export default async function AcademicCalendarPage() {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) redirect("/lobby");

  const year = currentYear();
  const [academicYear, closedDays] = await Promise.all([
    prisma.academicYear.findUnique({ where: { year } }),
    prisma.calendarEvent.findMany({
      where: {
        type: { in: ["HOLIDAY", "NO_CLASSES"] },
        date: { gte: new Date(Date.UTC(year, 0, 1)), lte: new Date(Date.UTC(year, 11, 31)) },
      },
      orderBy: { date: "asc" },
    }),
  ]);

  const scopes = [{ value: "institute", label: "Todo el instituto" }];

  return (
    <>
      <PageHeader
        back={{ href: "/lobby/administracion", label: "Volver a administración" }}
        title="Calendario lectivo"
        description="Cuándo empiezan y terminan las clases y qué días no hay clases. Con esto la plataforma sabe cuándo avisarle a un profesor que le falta cargar asistencia y cómo contar las faltas seguidas."
      />

      <section className="mb-10">
        <SectionTitle>Ciclo lectivo {year}</SectionTitle>
        <Card className="max-w-3xl">
          <AcademicYearForm
            year={year}
            initialStart={academicYear ? dateKey(academicYear.startDate) : ""}
            initialEnd={academicYear ? dateKey(academicYear.endDate) : ""}
          />
          {!academicYear && (
            <p className="mt-3 text-sm text-amber-700">
              Todavía no está cargado. Hasta entonces la plataforma no manda recordatorios de asistencia.
            </p>
          )}
        </Card>
      </section>

      <section className="mb-10">
        <SectionTitle>Feriados y días sin clases {year}</SectionTitle>
        {closedDays.length > 0 ? (
          <div className="flex flex-col gap-2">
            {closedDays.map((event) => (
              <EventItem
                key={event.id}
                event={{
                  id: event.id,
                  title: event.title,
                  type: event.type,
                  date: dateKey(event.date),
                  endDate: event.endDate ? dateKey(event.endDate) : null,
                  description: event.description,
                  scopeLabel: "Todo el instituto",
                  scopeValue: "institute",
                  matchWeekday: false,
                }}
                canManage
                canNonClass
                nonClassOnly
                scopes={scopes}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon="calendar"
            title="Todavía no hay feriados ni recesos cargados"
            description="Cargá los feriados y el receso invernal. Para varios días seguidos (por ejemplo el receso), usá el campo Hasta."
          />
        )}
      </section>

      <section>
        <SectionTitle>Agregar feriado o receso</SectionTitle>
        <Card className="max-w-3xl">
          <EventForm scopes={scopes} canNonClass nonClassOnly initial={{ type: "HOLIDAY", scope: "institute" }} />
        </Card>
      </section>
    </>
  );
}
