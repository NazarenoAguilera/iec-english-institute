import { describe, expect, it, beforeEach, vi } from "vitest";
import type { DeepMockProxy } from "vitest-mock-extended";
import type { PrismaClient } from "@prisma/client";

vi.mock("@/lib/prisma");
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/attendance/evaluate", () => ({ evaluateGroupAlerts: vi.fn() }));

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { evaluateGroupAlerts } from "@/lib/attendance/evaluate";
import { saveAttendance } from "@/lib/actions/attendance";

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;
const authMock = vi.mocked(auth as unknown as () => Promise<unknown>);
const evaluateMock = vi.mocked(evaluateGroupAlerts);

function loginAs(role: "TEACHER" | "STUDENT" | "ADMIN", opts: { id?: string; isAdmin?: boolean } = {}) {
  const id = opts.id ?? "t1";
  authMock.mockResolvedValue({ user: { id, role } } as never);
  prismaMock.user.findUnique.mockResolvedValue({ id, name: "Test", role, isAdmin: opts.isAdmin ?? false } as never);
}

const D1 = new Date("2025-03-03T00:00:00Z");
const D2 = new Date("2025-03-05T00:00:00Z");

const input = {
  month: "2025-03",
  days: [
    { date: "2025-03-03", held: true, absences: [{ enrollmentId: "e1", justified: false }] },
    { date: "2025-03-05", held: true, absences: [] },
  ],
};

describe("saveAttendance", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.group.findUnique.mockResolvedValue({ id: "g1", name: "1st Year A", teacherId: "t1" } as never);
    prismaMock.enrollment.findMany.mockResolvedValue([
      { id: "e1", student: { id: "s1", firstName: "Ana", lastName: "Acosta" } },
      { id: "e2", student: { id: "s2", firstName: "Bruno", lastName: "Zapata" } },
    ] as never);
    prismaMock.absence.findMany.mockResolvedValue([] as never);
    prismaMock.$transaction.mockImplementation((cb) =>
      (cb as (tx: typeof prismaMock) => unknown)(prismaMock) as never
    );
    prismaMock.attendanceSession.findMany
      .mockResolvedValueOnce([] as never)
      .mockResolvedValueOnce([
        { id: "ses1", date: D1 },
        { id: "ses2", date: D2 },
      ] as never);
    evaluateMock.mockResolvedValue(0);
  });

  it("rejects a teacher who does not run the group", async () => {
    loginAs("TEACHER", { id: "other" });

    await expect(saveAttendance("g1", input)).rejects.toThrow("profesor del grupo");
    expect(prismaMock.absence.createMany).not.toHaveBeenCalled();
  });

  it("rejects students", async () => {
    loginAs("STUDENT");

    await expect(saveAttendance("g1", input)).rejects.toThrow("Solo un profesor");
  });

  it("creates the sessions and their absences, then checks for alerts", async () => {
    loginAs("TEACHER");
    evaluateMock.mockResolvedValue(1);

    const result = await saveAttendance("g1", input);

    expect(result).toEqual({ saved: 2, alerts: 1 });
    expect(prismaMock.attendanceSession.createMany).toHaveBeenCalledWith({
      data: [
        { groupId: "g1", date: D1, held: true, recordedById: "t1" },
        { groupId: "g1", date: D2, held: true, recordedById: "t1" },
      ],
    });
    expect(prismaMock.absence.deleteMany).toHaveBeenCalledWith({ where: { sessionId: { in: ["ses1", "ses2"] } } });
    expect(prismaMock.absence.createMany).toHaveBeenCalledWith({
      data: [{ sessionId: "ses1", enrollmentId: "e1", justified: false }],
    });
    expect(evaluateMock).toHaveBeenCalledWith("g1");
  });

  it("stores no absences for a suspended class", async () => {
    loginAs("TEACHER");

    await saveAttendance("g1", {
      month: "2025-03",
      days: [{ date: "2025-03-03", held: false, absences: [{ enrollmentId: "e1", justified: false }] }],
    });

    expect(prismaMock.absence.createMany).not.toHaveBeenCalled();
  });

  it("updates sessions that already exist instead of duplicating them", async () => {
    loginAs("TEACHER");
    prismaMock.attendanceSession.findMany.mockReset();
    prismaMock.attendanceSession.findMany
      .mockResolvedValueOnce([{ id: "ses1", date: D1 }] as never)
      .mockResolvedValueOnce([{ id: "ses1", date: D1 }] as never);

    await saveAttendance("g1", { month: "2025-03", days: [input.days[0]] });

    expect(prismaMock.attendanceSession.createMany).not.toHaveBeenCalled();
    expect(prismaMock.attendanceSession.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["ses1"] } },
      data: { held: true, recordedById: "t1" },
    });
  });

  it("does not accept attendance for future dates", async () => {
    loginAs("TEACHER");

    await expect(
      saveAttendance("g1", { month: "2099-01", days: [{ date: "2099-01-05", held: true, absences: [] }] })
    ).rejects.toThrow("fechas futuras");
  });

  it("rejects dates outside the chosen month and invalid dates", async () => {
    loginAs("TEACHER");

    await expect(
      saveAttendance("g1", { month: "2025-03", days: [{ date: "2025-04-01", held: true, absences: [] }] })
    ).rejects.toThrow("no pertenecen al mes");
    await expect(
      saveAttendance("g1", { month: "2025-03", days: [{ date: "2025-03-32", held: true, absences: [] }] })
    ).rejects.toThrow("no es válida");
  });

  it("rejects absences for students that are not in the group", async () => {
    loginAs("TEACHER");

    await expect(
      saveAttendance("g1", {
        month: "2025-03",
        days: [{ date: "2025-03-03", held: true, absences: [{ enrollmentId: "intruder", justified: false }] }],
      })
    ).rejects.toThrow("no pertenece a este grupo");
  });

  it("keeps the saved attendance even if the alert check fails", async () => {
    loginAs("TEACHER");
    evaluateMock.mockRejectedValue(new Error("boom"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await saveAttendance("g1", input);

    expect(result).toEqual({ saved: 2, alerts: 0 });
    spy.mockRestore();
  });
});

describe("saveAttendance history", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Los valores "una vez" de otros tests pueden haber quedado sin consumir.
    prismaMock.attendanceSession.findMany.mockReset();
    loginAs("TEACHER");
    prismaMock.group.findUnique.mockResolvedValue({ id: "g1", name: "1st Year A", teacherId: "t1" } as never);
    prismaMock.enrollment.findMany.mockResolvedValue([
      { id: "e1", student: { id: "s1", firstName: "Ana", lastName: "Acosta" } },
    ] as never);
    prismaMock.$transaction.mockImplementation((cb) => (cb as (tx: typeof prismaMock) => unknown)(prismaMock) as never);
    prismaMock.attendanceSession.createMany.mockResolvedValue({ count: 1 });
    evaluateMock.mockResolvedValue(0);
  });

  it("records the new class and the absence loaded, with who did it", async () => {
    prismaMock.attendanceSession.findMany
      .mockResolvedValueOnce([] as never)
      .mockResolvedValueOnce([{ id: "ses1", date: D1 }] as never);
    prismaMock.absence.findMany.mockResolvedValue([] as never);

    await saveAttendance("g1", { month: "2025-03", days: [input.days[0]] });

    expect(prismaMock.auditLog.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          kind: "ATTENDANCE",
          studentId: null,
          summary: "Registró la asistencia de la clase del 03/03",
          actorId: "t1",
          groupId: "g1",
          groupName: "1st Year A",
        }),
        expect.objectContaining({
          studentId: "s1",
          studentName: "Acosta, Ana",
          summary: "Falta del 03/03: cargó una falta injustificada",
        }),
      ],
    });
  });

  it("writes nothing when the same attendance is saved again", async () => {
    prismaMock.attendanceSession.findMany
      .mockResolvedValueOnce([{ id: "ses1", date: D1, held: true }] as never)
      .mockResolvedValueOnce([{ id: "ses1", date: D1 }] as never);
    prismaMock.absence.findMany.mockResolvedValue([
      { enrollmentId: "e1", justified: false, session: { date: D1 } },
    ] as never);

    await saveAttendance("g1", { month: "2025-03", days: [input.days[0]] });

    expect(prismaMock.auditLog.createMany).not.toHaveBeenCalled();
  });
});
