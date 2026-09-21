"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { EnrollmentStatus, Role, type LevelKind } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { toActionError } from "@/lib/actionError";
import { currentYear } from "@/lib/access";
import { requireAdmin, requireGroupManager, requireStaffActor } from "@/lib/authz";
import { isAdmin } from "@/lib/permissions";
import { enrollmentConflict } from "@/lib/enrollmentRules";
import { fullName, normalizeName, parseRosterLine } from "@/lib/names";
import { isValidTime } from "@/lib/schedule";

const MAX_BULK_STUDENTS = 100;

const groupSchema = z.object({
  name: z.string().trim().min(1, "El nombre del grupo es obligatorio").max(100),
  levelId: z.string().min(1, "Elegí el nivel del grupo"),
  weekdays: z
    .array(z.number().int().min(1).max(6))
    .min(1, "Elegí al menos un día de cursada")
    .transform((days) => [...new Set(days)].sort((a, b) => a - b)),
  startTime: z
    .string()
    .trim()
    .refine((value) => value === "" || isValidTime(value), "El horario debe tener formato HH:MM")
    .transform((value) => value || null),
  room: z
    .string()
    .trim()
    .max(100)
    .transform((value) => value || null),
  teacherId: z.string().nullable().optional(),
});

export type GroupInput = z.input<typeof groupSchema>;

function parseOrThrow<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new Error(result.error.issues[0].message);
  }
  return result.data;
}

function refresh() {
  revalidatePath("/lobby", "layout");
}

async function resolveTeacherId(
  actor: { id: string; role: Role; isAdmin: boolean },
  requested: string | null | undefined,
  current?: string | null
): Promise<string | null> {
  // Solo un administrador puede asignar o reasignar profesores; un profesor que
  // crea un grupo queda como su docente.
  if (!isAdmin(actor)) {
    return current !== undefined ? current : actor.role === Role.TEACHER ? actor.id : null;
  }

  if (requested === undefined) return current ?? null;
  if (requested === null || requested === "") return null;

  const teacher = await prisma.user.findUnique({
    where: { id: requested },
    select: { role: true },
  });
  if (!teacher || teacher.role !== Role.TEACHER) {
    throw new Error("El docente elegido no es un profesor");
  }
  return requested;
}

export async function createGroup(input: GroupInput) {
  const actor = await requireStaffActor();
  const data = parseOrThrow(groupSchema, input);

  const level = await prisma.level.findUnique({ where: { id: data.levelId }, select: { id: true } });
  if (!level) throw new Error("El nivel elegido no existe");

  const teacherId = await resolveTeacherId(actor, data.teacherId);

  try {
    const group = await prisma.group.create({
      data: {
        name: data.name,
        levelId: data.levelId,
        weekdays: data.weekdays,
        startTime: data.startTime,
        room: data.room,
        teacherId,
        year: currentYear(),
      },
    });
    refresh();
    return group.id;
  } catch (err) {
    throw toActionError(err, "createGroup");
  }
}

export async function updateGroup(groupId: string, input: GroupInput) {
  const { user, group } = await requireGroupManager(groupId);
  const data = parseOrThrow(groupSchema, input);

  const level = await prisma.level.findUnique({ where: { id: data.levelId }, select: { id: true } });
  if (!level) throw new Error("El nivel elegido no existe");

  const teacherId = await resolveTeacherId(user, data.teacherId, group.teacherId);

  try {
    await prisma.group.update({
      where: { id: groupId },
      data: {
        name: data.name,
        levelId: data.levelId,
        weekdays: data.weekdays,
        startTime: data.startTime,
        room: data.room,
        teacherId,
      },
    });
  } catch (err) {
    throw toActionError(err, "updateGroup");
  }

  refresh();
}

export async function deleteGroup(groupId: string) {
  await requireAdmin();

  try {
    await prisma.group.delete({ where: { id: groupId } });
  } catch (err) {
    throw toActionError(err, "deleteGroup");
  }

  refresh();
}

type EnrollTarget = { id: string; year: number; level: { id: string; kind: LevelKind } };

async function loadTarget(groupId: string): Promise<EnrollTarget> {
  const group = await prisma.group.findUnique({
    where: { id: groupId },
    select: { id: true, year: true, level: { select: { id: true, kind: true } } },
  });
  if (!group) throw new Error("El grupo no existe");
  return group;
}

/** Devuelve el motivo por el que no se puede inscribir, o null si esta todo bien. */
async function conflictFor(studentId: string, target: EnrollTarget): Promise<string | null> {
  const active = await prisma.enrollment.findMany({
    where: { studentId, status: EnrollmentStatus.ACTIVE, group: { year: target.year } },
    select: { group: { select: { name: true, levelId: true, level: { select: { kind: true } } } } },
  });

  return enrollmentConflict(
    { levelId: target.level.id, kind: target.level.kind },
    active.map((e) => ({
      levelId: e.group.levelId,
      kind: e.group.level.kind,
      groupName: e.group.name,
    }))
  );
}

async function enroll(studentId: string, target: EnrollTarget) {
  const existing = await prisma.enrollment.findUnique({
    where: { groupId_studentId: { groupId: target.id, studentId } },
  });
  if (existing) {
    throw new Error("El alumno ya está en este grupo");
  }

  const conflict = await conflictFor(studentId, target);
  if (conflict) throw new Error(conflict);

  await prisma.enrollment.create({ data: { groupId: target.id, studentId } });
}

const nameSchema = z.string().trim().min(1, "Completá nombre y apellido").max(100);

/** Alumno nuevo (todavia sin cuenta) cargado en la lista del grupo. */
export async function addStudentToGroup(groupId: string, firstName: string, lastName: string) {
  await requireGroupManager(groupId);
  const first = parseOrThrow(nameSchema, firstName);
  const last = parseOrThrow(nameSchema, lastName);
  await loadTarget(groupId);

  try {
    await prisma.student.create({
      data: { firstName: first, lastName: last, enrollments: { create: { groupId } } },
    });
  } catch (err) {
    throw toActionError(err, "addStudentToGroup");
  }

  refresh();
}

export type BulkResult = { added: number; reused: number; skipped: string[] };

/** Pega una lista ("Apellido, Nombre" por linea) y la carga completa en el grupo. */
export async function addStudentsBulk(groupId: string, rawText: string): Promise<BulkResult> {
  await requireGroupManager(groupId);
  const target = await loadTarget(groupId);

  const lines = rawText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) {
    throw new Error("Pegá al menos un alumno, uno por línea (Apellido, Nombre)");
  }
  if (lines.length > MAX_BULK_STUDENTS) {
    throw new Error(`Podés cargar hasta ${MAX_BULK_STUDENTS} alumnos a la vez`);
  }

  const knownStudents = await prisma.student.findMany({
    select: { id: true, firstName: true, lastName: true },
  });
  const byName = new Map<string, string[]>();
  for (const s of knownStudents) {
    const key = normalizeName(`${s.lastName}|${s.firstName}`);
    byName.set(key, [...(byName.get(key) ?? []), s.id]);
  }

  const result: BulkResult = { added: 0, reused: 0, skipped: [] };
  const toCreate: { firstName: string; lastName: string }[] = [];
  const toReuse: { id: string; label: string }[] = [];
  const seen = new Set<string>();

  for (const line of lines) {
    const parsed = parseRosterLine(line);
    if (!parsed) {
      result.skipped.push(`${line} (formato: Apellido, Nombre)`);
      continue;
    }

    const label = `${parsed.lastName}, ${parsed.firstName}`;
    const key = normalizeName(`${parsed.lastName}|${parsed.firstName}`);
    if (seen.has(key)) {
      result.skipped.push(`${label} (repetido en la lista)`);
      continue;
    }
    seen.add(key);

    const matches = byName.get(key) ?? [];
    if (matches.length > 1) {
      result.skipped.push(`${label} (hay varios alumnos con ese nombre: agregalo a mano)`);
    } else if (matches.length === 1) {
      toReuse.push({ id: matches[0], label });
    } else {
      toCreate.push({ firstName: parsed.firstName, lastName: parsed.lastName });
    }
  }

  if (toCreate.length > 0) {
    try {
      await prisma.$transaction(async (tx) => {
        const created = await tx.student.createManyAndReturn({ data: toCreate, select: { id: true } });
        await tx.enrollment.createMany({
          data: created.map((student) => ({ groupId, studentId: student.id })),
        });
      });
      result.added = toCreate.length;
    } catch (err) {
      throw toActionError(err, "addStudentsBulk");
    }
  }

  for (const existing of toReuse) {
    try {
      await enroll(existing.id, target);
      result.reused += 1;
    } catch (err) {
      result.skipped.push(`${existing.label} (${err instanceof Error ? err.message : "error"})`);
    }
  }

  refresh();
  return result;
}

/** Inscribe a un alumno que ya existe en el sistema (por ejemplo, para sumarlo a Conversation). */
export async function enrollExistingStudent(groupId: string, studentId: string) {
  await requireGroupManager(groupId);
  const target = await loadTarget(groupId);

  const student = await prisma.student.findUnique({ where: { id: studentId }, select: { id: true } });
  if (!student) throw new Error("El alumno no existe");

  await enroll(studentId, target);
  refresh();
}

/** Inscribe a un alumno que ya tiene cuenta. Si todavia no tiene ficha en la lista, la crea a partir de su cuenta. */
export async function enrollAccount(groupId: string, userId: string) {
  await requireGroupManager(groupId);
  const target = await loadTarget(groupId);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, firstName: true, lastName: true, role: true, student: { select: { id: true } } },
  });
  if (!user || user.role !== Role.STUDENT) throw new Error("La cuenta no es de un alumno");

  let studentId = user.student?.id;
  if (!studentId) {
    const parts = user.name.trim().split(/\s+/);
    const firstName = user.firstName ?? (parts.length > 1 ? parts.slice(0, -1).join(" ") : user.name);
    const lastName = user.lastName ?? (parts.length > 1 ? parts[parts.length - 1] : "-");
    const created = await prisma.student.create({
      data: { firstName, lastName, userId: user.id },
    });
    studentId = created.id;
  }

  await enroll(studentId, target);
  refresh();
}

export async function setEnrollmentStatus(enrollmentId: string, status: EnrollmentStatus) {
  const enrollment = await prisma.enrollment.findUnique({
    where: { id: enrollmentId },
    select: { id: true, groupId: true, studentId: true },
  });
  if (!enrollment) throw new Error("La inscripción no existe");
  await requireGroupManager(enrollment.groupId);

  if (status === EnrollmentStatus.ACTIVE) {
    const target = await loadTarget(enrollment.groupId);
    const conflict = await conflictFor(enrollment.studentId, target);
    if (conflict) throw new Error(conflict);
  }

  try {
    await prisma.enrollment.update({
      where: { id: enrollmentId },
      data: {
        status,
        droppedAt: status === EnrollmentStatus.DROPPED ? new Date() : null,
      },
    });
  } catch (err) {
    throw toActionError(err, "setEnrollmentStatus");
  }

  refresh();
}

export async function removeEnrollment(enrollmentId: string) {
  await requireAdmin();

  try {
    await prisma.enrollment.delete({ where: { id: enrollmentId } });
  } catch (err) {
    throw toActionError(err, "removeEnrollment");
  }

  refresh();
}

async function requireStudentManager(studentId: string) {
  const actor = await requireStaffActor();
  if (isAdmin(actor)) return actor;

  const shared = await prisma.enrollment.count({
    where: { studentId, group: { teacherId: actor.id } },
  });
  if (shared === 0) {
    throw new Error("Solo podés modificar alumnos de tus propios grupos");
  }
  return actor;
}

export async function updateStudentName(studentId: string, firstName: string, lastName: string) {
  await requireStudentManager(studentId);
  const first = parseOrThrow(nameSchema, firstName);
  const last = parseOrThrow(nameSchema, lastName);

  try {
    const student = await prisma.student.update({
      where: { id: studentId },
      data: { firstName: first, lastName: last },
      select: { userId: true },
    });
    if (student.userId) {
      await prisma.user.update({
        where: { id: student.userId },
        data: { firstName: first, lastName: last, name: fullName(first, last) },
      });
    }
  } catch (err) {
    throw toActionError(err, "updateStudentName");
  }

  refresh();
}

/** Vincula la cuenta de un alumno con su lugar en la lista de los grupos. */
export async function linkStudentAccount(studentId: string, userId: string) {
  await requireStudentManager(studentId);

  const [student, user] = await Promise.all([
    prisma.student.findUnique({ where: { id: studentId }, select: { userId: true } }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, student: { select: { id: true } } },
    }),
  ]);
  if (!student) throw new Error("El alumno no existe");
  if (student.userId) throw new Error("Ese alumno ya tiene una cuenta vinculada");
  if (!user || user.role !== Role.STUDENT) throw new Error("La cuenta no es de un alumno");
  if (user.student) throw new Error("Esa cuenta ya está vinculada a otro alumno");

  try {
    await prisma.student.update({ where: { id: studentId }, data: { userId } });
  } catch (err) {
    throw toActionError(err, "linkStudentAccount");
  }

  refresh();
}

export async function unlinkStudentAccount(studentId: string) {
  await requireStudentManager(studentId);

  try {
    await prisma.student.update({ where: { id: studentId }, data: { userId: null } });
  } catch (err) {
    throw toActionError(err, "unlinkStudentAccount");
  }

  refresh();
}
