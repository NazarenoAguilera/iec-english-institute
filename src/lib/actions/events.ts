"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { EventType, NotificationType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { toActionError } from "@/lib/actionError";
import { requireAdmin, requireStaffActor } from "@/lib/authz";
import { isAdmin } from "@/lib/permissions";
import { dateKey, formatDateEs, monthParam, parseDateInput } from "@/lib/dates";
import {
  EVENT_TYPE_LABEL,
  isNonClassType,
  isNotifiableType,
  parseScope,
} from "@/lib/events";
import { studentUserIdsForScope } from "@/lib/audience";
import { notifyUsers } from "@/lib/notify";

const MAX_RANGE_DAYS = 120;

const eventSchema = z.object({
  title: z.string().trim().min(1, "El título es obligatorio").max(200),
  type: z.enum(EventType, "Elegí el tipo de evento"),
  date: z.string().min(1, "Elegí la fecha"),
  endDate: z.string().optional(),
  description: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .transform((value) => value || null),
  scope: z.string().min(1, "Elegí a quién le corresponde"),
  matchWeekday: z.boolean().optional(),
});

export type EventInput = z.input<typeof eventSchema>;

function refresh() {
  revalidatePath("/lobby", "layout");
}

async function normalize(actor: Awaited<ReturnType<typeof requireStaffActor>>, input: EventInput) {
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0].message);
  const data = parsed.data;
  const type = data.type;

  const date = parseDateInput(data.date);
  if (!date) throw new Error("La fecha no es válida");

  let endDate: Date | null = null;
  if (data.endDate) {
    endDate = parseDateInput(data.endDate);
    if (!endDate) throw new Error("La fecha de fin no es válida");
    if (endDate.getTime() < date.getTime()) throw new Error("La fecha de fin no puede ser anterior al inicio");
    if (endDate.getTime() === date.getTime()) endDate = null;
    else if ((endDate.getTime() - date.getTime()) / 86_400_000 > MAX_RANGE_DAYS) {
      throw new Error(`El rango no puede superar los ${MAX_RANGE_DAYS} días`);
    }
  }

  const scope = parseScope(data.scope);
  if (!scope) throw new Error("El alcance del evento no es válido");

  const admin = isAdmin(actor);
  let groupId: string | null = null;
  let levelId: string | null = null;

  if (scope.kind === "group") {
    const group = await prisma.group.findUnique({
      where: { id: scope.id },
      select: { id: true, teacherId: true },
    });
    if (!group) throw new Error("El grupo no existe");
    if (!admin && group.teacherId !== actor.id) {
      throw new Error("Solo podés cargar eventos en tus propios grupos");
    }
    groupId = group.id;
  } else {
    if (!admin) throw new Error("Solo la administración puede cargar eventos para todo el instituto o un nivel");
    if (scope.kind === "level") {
      const level = await prisma.level.findUnique({ where: { id: scope.id }, select: { id: true } });
      if (!level) throw new Error("El nivel no existe");
      levelId = level.id;
    }
  }

  if (isNonClassType(type) && (groupId || levelId)) {
    throw new Error("Los feriados y recesos valen para todo el instituto");
  }

  return {
    title: data.title,
    type,
    date,
    endDate,
    description: data.description,
    groupId,
    levelId,
    matchWeekday: levelId ? data.matchWeekday === true : false,
  };
}

export async function createEvent(input: EventInput) {
  const actor = await requireStaffActor();
  const values = await normalize(actor, input);

  let event;
  try {
    event = await prisma.calendarEvent.create({ data: { ...values, createdById: actor.id } });
  } catch (err) {
    throw toActionError(err, "createEvent");
  }

  if (isNotifiableType(event.type)) {
    const recipients = await studentUserIdsForScope(event);
    await notifyUsers(
      recipients,
      NotificationType.EVENT,
      `${EVENT_TYPE_LABEL[event.type]}: ${event.title} · ${formatDateEs(event.date)}`,
      `/lobby/calendario?mes=${monthParam(event.date.getUTCFullYear(), event.date.getUTCMonth())}`
    );
  }

  refresh();
}

async function requireEventManager(eventId: string) {
  const actor = await requireStaffActor();
  const event = await prisma.calendarEvent.findUnique({
    where: { id: eventId },
    select: { id: true, groupId: true, group: { select: { teacherId: true } } },
  });
  if (!event) throw new Error("El evento no existe");

  const owns = event.groupId !== null && event.group?.teacherId === actor.id;
  if (!isAdmin(actor) && !owns) {
    throw new Error("No tenés permiso para modificar este evento");
  }
  return actor;
}

export async function updateEvent(eventId: string, input: EventInput) {
  const actor = await requireEventManager(eventId);
  const values = await normalize(actor, input);

  try {
    await prisma.calendarEvent.update({
      where: { id: eventId },
      data: { ...values, reminderSentAt: null },
    });
  } catch (err) {
    throw toActionError(err, "updateEvent");
  }

  refresh();
}

export async function deleteEvent(eventId: string) {
  await requireEventManager(eventId);

  try {
    await prisma.calendarEvent.delete({ where: { id: eventId } });
  } catch (err) {
    throw toActionError(err, "deleteEvent");
  }

  refresh();
}

const academicYearSchema = z.object({
  year: z.number().int().min(2020).max(2100),
  startDate: z.string(),
  endDate: z.string(),
});

export async function saveAcademicYear(input: z.input<typeof academicYearSchema>) {
  await requireAdmin();

  const parsed = academicYearSchema.safeParse(input);
  if (!parsed.success) throw new Error("Revisá el año y las fechas del ciclo lectivo");

  const start = parseDateInput(parsed.data.startDate);
  const end = parseDateInput(parsed.data.endDate);
  if (!start || !end) throw new Error("Las fechas del ciclo lectivo no son válidas");
  if (end.getTime() <= start.getTime()) throw new Error("El fin del ciclo tiene que ser posterior al inicio");
  if (start.getUTCFullYear() !== parsed.data.year) {
    throw new Error(`El inicio del ciclo tiene que ser de ${parsed.data.year} (${dateKey(start)})`);
  }

  try {
    await prisma.academicYear.upsert({
      where: { year: parsed.data.year },
      update: { startDate: start, endDate: end },
      create: { year: parsed.data.year, startDate: start, endDate: end },
    });
  } catch (err) {
    throw toActionError(err, "saveAcademicYear");
  }

  refresh();
}
