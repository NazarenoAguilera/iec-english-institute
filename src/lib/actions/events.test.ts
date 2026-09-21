import { describe, expect, it, beforeEach, vi } from "vitest";
import type { DeepMockProxy } from "vitest-mock-extended";
import type { PrismaClient } from "@prisma/client";

vi.mock("@/lib/prisma");
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/notify", () => ({ notifyRole: vi.fn(), notifyUsers: vi.fn() }));
vi.mock("@/lib/audience", () => ({ studentUserIdsForScope: vi.fn() }));

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { notifyUsers } from "@/lib/notify";
import { studentUserIdsForScope } from "@/lib/audience";
import { createEvent, deleteEvent, saveAcademicYear, updateEvent } from "@/lib/actions/events";

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;
const authMock = vi.mocked(auth as unknown as () => Promise<unknown>);
const notifyMock = vi.mocked(notifyUsers);
const audienceMock = vi.mocked(studentUserIdsForScope);

type Role = "TEACHER" | "STUDENT" | "ADMIN";

function loginAs(role: Role, opts: { id?: string; isAdmin?: boolean } = {}) {
  const id = opts.id ?? "u1";
  const current = { id, name: "Test", role, isAdmin: opts.isAdmin ?? false };
  authMock.mockResolvedValue({ user: { id, role } } as never);
  prismaMock.user.findUnique.mockResolvedValue(current as never);
  return current;
}

const exam = {
  title: "Examen de Present Perfect",
  type: "EXAM" as const,
  date: "2026-10-07",
  scope: "group:g1",
};

function createdEvent(overrides: Record<string, unknown> = {}) {
  return {
    id: "e1",
    title: exam.title,
    type: "EXAM",
    date: new Date("2026-10-07T00:00:00Z"),
    endDate: null,
    groupId: "g1",
    levelId: null,
    matchWeekday: false,
    ...overrides,
  };
}

describe("createEvent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    audienceMock.mockResolvedValue(["s1", "s2"]);
    prismaMock.calendarEvent.create.mockImplementation(((args: { data: Record<string, unknown> }) =>
      Promise.resolve({ id: "e1", ...args.data })) as never);
  });

  it("rejects students", async () => {
    loginAs("STUDENT");

    await expect(createEvent(exam)).rejects.toThrow("Solo un profesor");
    expect(prismaMock.calendarEvent.create).not.toHaveBeenCalled();
  });

  it("lets a teacher add an event to their own group and notifies its students", async () => {
    loginAs("TEACHER", { id: "t1" });
    prismaMock.group.findUnique.mockResolvedValue({ id: "g1", teacherId: "t1" } as never);

    await createEvent(exam);

    expect(prismaMock.calendarEvent.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ groupId: "g1", levelId: null, createdById: "t1", type: "EXAM" }),
    });
    expect(notifyMock).toHaveBeenCalledWith(
      ["s1", "s2"],
      "EVENT",
      "Examen: Examen de Present Perfect · miércoles 7 de octubre",
      "/lobby/calendario?mes=2026-10"
    );
  });

  it("does not let a teacher add events to someone else's group", async () => {
    loginAs("TEACHER", { id: "t1" });
    prismaMock.group.findUnique.mockResolvedValue({ id: "g1", teacherId: "t2" } as never);

    await expect(createEvent(exam)).rejects.toThrow("tus propios grupos");
    expect(prismaMock.calendarEvent.create).not.toHaveBeenCalled();
  });

  it("does not let a teacher publish for the whole institute or a level", async () => {
    loginAs("TEACHER", { id: "t1" });

    await expect(createEvent({ ...exam, scope: "institute" })).rejects.toThrow("Solo la administración");
    await expect(createEvent({ ...exam, scope: "level:l1" })).rejects.toThrow("Solo la administración");
  });

  it("lets an admin publish for a level, matching class weekdays", async () => {
    loginAs("ADMIN");
    prismaMock.level.findUnique.mockResolvedValue({ id: "l1" } as never);

    await createEvent({ ...exam, scope: "level:l1", matchWeekday: true });

    expect(prismaMock.calendarEvent.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ levelId: "l1", groupId: null, matchWeekday: true }),
    });
  });

  it("stores holidays for the whole institute without notifying anyone", async () => {
    loginAs("ADMIN");

    await createEvent({ title: "Día de la Bandera", type: "HOLIDAY", date: "2026-06-20", scope: "institute" });

    expect(prismaMock.calendarEvent.create).toHaveBeenCalled();
    expect(notifyMock).not.toHaveBeenCalled();
  });

  it("refuses a holiday scoped to a level", async () => {
    loginAs("ADMIN");
    prismaMock.level.findUnique.mockResolvedValue({ id: "l1" } as never);

    await expect(
      createEvent({ title: "Feriado", type: "HOLIDAY", date: "2026-06-20", scope: "level:l1" })
    ).rejects.toThrow("todo el instituto");
  });

  it("validates dates and ranges", async () => {
    loginAs("ADMIN");

    await expect(createEvent({ ...exam, scope: "institute", date: "2026-02-31" })).rejects.toThrow("no es válida");
    await expect(
      createEvent({ ...exam, scope: "institute", date: "2026-07-10", endDate: "2026-07-01" })
    ).rejects.toThrow("anterior al inicio");
    await expect(
      createEvent({ ...exam, scope: "institute", date: "2026-01-01", endDate: "2026-12-31" })
    ).rejects.toThrow("no puede superar");
  });

  it("requires a title", async () => {
    loginAs("ADMIN");

    await expect(createEvent({ ...exam, scope: "institute", title: "  " })).rejects.toThrow("título");
  });
});

describe("updateEvent and deleteEvent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lets the teacher of the group edit its events and resets the reminder", async () => {
    loginAs("TEACHER", { id: "t1" });
    prismaMock.calendarEvent.findUnique.mockResolvedValue({ id: "e1", groupId: "g1", group: { teacherId: "t1" } } as never);
    prismaMock.group.findUnique.mockResolvedValue({ id: "g1", teacherId: "t1" } as never);
    prismaMock.calendarEvent.update.mockResolvedValue(createdEvent() as never);

    await updateEvent("e1", exam);

    expect(prismaMock.calendarEvent.update).toHaveBeenCalledWith({
      where: { id: "e1" },
      data: expect.objectContaining({ reminderSentAt: null }),
    });
  });

  it("stops a teacher from touching institute-wide events", async () => {
    loginAs("TEACHER", { id: "t1" });
    prismaMock.calendarEvent.findUnique.mockResolvedValue({ id: "e2", groupId: null, group: null } as never);

    await expect(deleteEvent("e2")).rejects.toThrow("No tenés permiso");
    expect(prismaMock.calendarEvent.delete).not.toHaveBeenCalled();
  });

  it("lets an admin delete any event", async () => {
    loginAs("ADMIN");
    prismaMock.calendarEvent.findUnique.mockResolvedValue({ id: "e2", groupId: null, group: null } as never);
    prismaMock.calendarEvent.delete.mockResolvedValue({} as never);

    await deleteEvent("e2");

    expect(prismaMock.calendarEvent.delete).toHaveBeenCalledWith({ where: { id: "e2" } });
  });
});

describe("saveAcademicYear", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.academicYear.upsert.mockResolvedValue({} as never);
  });

  it("is admin-only", async () => {
    loginAs("TEACHER");

    await expect(saveAcademicYear({ year: 2026, startDate: "2026-03-02", endDate: "2026-12-15" })).rejects.toThrow(
      "Solo un administrador"
    );
  });

  it("saves the school year bounds", async () => {
    loginAs("ADMIN");

    await saveAcademicYear({ year: 2026, startDate: "2026-03-02", endDate: "2026-12-15" });

    expect(prismaMock.academicYear.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ where: { year: 2026 } })
    );
  });

  it("rejects an end date before the start", async () => {
    loginAs("ADMIN");

    await expect(saveAcademicYear({ year: 2026, startDate: "2026-12-15", endDate: "2026-03-02" })).rejects.toThrow(
      "posterior al inicio"
    );
  });

  it("rejects a start date from another year", async () => {
    loginAs("ADMIN");

    await expect(saveAcademicYear({ year: 2026, startDate: "2025-03-02", endDate: "2026-12-15" })).rejects.toThrow(
      "tiene que ser de 2026"
    );
  });
});
