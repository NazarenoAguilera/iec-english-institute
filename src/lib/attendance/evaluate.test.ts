import { describe, expect, it, beforeEach, vi } from "vitest";
import type { DeepMockProxy } from "vitest-mock-extended";
import { Prisma, type PrismaClient } from "@prisma/client";

vi.mock("@/lib/prisma");
vi.mock("@/lib/notify", () => ({ notifyRole: vi.fn(), notifyUsers: vi.fn() }));

import { prisma } from "@/lib/prisma";
import { notifyUsers } from "@/lib/notify";
import { evaluateGroupAlerts } from "@/lib/attendance/evaluate";

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;
const notifyMock = vi.mocked(notifyUsers);

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const now = new Date("2026-10-15T15:00:00Z");

const sessions = ["2026-10-05", "2026-10-07", "2026-10-12", "2026-10-14"].map((d) => ({
  id: `s-${d}`,
  date: day(d),
}));

function enrollment(id: string, status: "ACTIVE" | "DROPPED", userId: string | null, name: [string, string]) {
  return { id, status, student: { firstName: name[0], lastName: name[1], userId } };
}

function absencesFor(enrollmentId: string) {
  return sessions.map((s) => ({ sessionId: s.id, enrollmentId }));
}

describe("evaluateGroupAlerts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.attendanceSession.findMany.mockResolvedValue(sessions as never);
    prismaMock.absenceAlert.findMany.mockResolvedValue([]);
    prismaMock.absenceAlert.create.mockResolvedValue({} as never);
  });

  it("alerts both the student and the teacher after four missed classes in a row", async () => {
    prismaMock.group.findUnique.mockResolvedValue({
      id: "g1",
      name: "1st Year A",
      teacherId: "t1",
      enrollments: [
        enrollment("e1", "ACTIVE", "u1", ["Julieta", "Campanello"]),
        enrollment("e2", "ACTIVE", "u2", ["Noelia", "Fioquetti"]),
      ],
    } as never);
    prismaMock.absence.findMany.mockResolvedValue(absencesFor("e1") as never);

    const sent = await evaluateGroupAlerts("g1", now);

    expect(sent).toBe(1);
    expect(prismaMock.absenceAlert.create).toHaveBeenCalledWith({
      data: { enrollmentId: "e1", month: "2026-10", reason: "CONSECUTIVE" },
    });

    const expiresAt = new Date("2026-10-18T15:00:00Z");
    expect(notifyMock).toHaveBeenCalledWith(
      ["u1"],
      "ABSENCE_ALERT",
      expect.stringContaining("Faltaste a 4 clases seguidas de 1st Year A"),
      "/lobby/grupos/g1",
      { expiresAt }
    );
    expect(notifyMock).toHaveBeenCalledWith(
      ["t1"],
      "ABSENCE_ALERT",
      "Julieta Campanello faltó a 4 clases seguidas en 1st Year A.",
      "/lobby/grupos/g1/asistencia?mes=2026-10",
      { expiresAt }
    );
  });

  it("still alerts the teacher when the student has no account yet", async () => {
    prismaMock.group.findUnique.mockResolvedValue({
      id: "g1",
      name: "1st Year A",
      teacherId: "t1",
      enrollments: [enrollment("e1", "ACTIVE", null, ["Julieta", "Campanello"])],
    } as never);
    prismaMock.absence.findMany.mockResolvedValue(absencesFor("e1") as never);

    await evaluateGroupAlerts("g1", now);

    expect(notifyMock).toHaveBeenCalledTimes(1);
    expect(notifyMock).toHaveBeenCalledWith(["t1"], "ABSENCE_ALERT", expect.any(String), expect.any(String), expect.anything());
  });

  it("does not alert for students who were dropped", async () => {
    prismaMock.group.findUnique.mockResolvedValue({
      id: "g1",
      name: "1st Year A",
      teacherId: "t1",
      enrollments: [enrollment("e1", "DROPPED", "u1", ["Julieta", "Campanello"])],
    } as never);
    prismaMock.absence.findMany.mockResolvedValue(absencesFor("e1") as never);

    expect(await evaluateGroupAlerts("g1", now)).toBe(0);
    expect(notifyMock).not.toHaveBeenCalled();
  });

  it("does not repeat an alert already sent this month", async () => {
    prismaMock.group.findUnique.mockResolvedValue({
      id: "g1",
      name: "1st Year A",
      teacherId: "t1",
      enrollments: [enrollment("e1", "ACTIVE", "u1", ["Julieta", "Campanello"])],
    } as never);
    prismaMock.absence.findMany.mockResolvedValue(absencesFor("e1") as never);
    prismaMock.absenceAlert.findMany.mockResolvedValue([
      { enrollmentId: "e1", month: "2026-10", createdAt: day("2026-10-14") },
    ] as never);

    expect(await evaluateGroupAlerts("g1", now)).toBe(0);
    expect(prismaMock.absenceAlert.create).not.toHaveBeenCalled();
  });

  it("skips quietly if another evaluation already registered the alert", async () => {
    prismaMock.group.findUnique.mockResolvedValue({
      id: "g1",
      name: "1st Year A",
      teacherId: "t1",
      enrollments: [enrollment("e1", "ACTIVE", "u1", ["Julieta", "Campanello"])],
    } as never);
    prismaMock.absence.findMany.mockResolvedValue(absencesFor("e1") as never);
    prismaMock.absenceAlert.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("Unique constraint", { code: "P2002", clientVersion: "test" })
    );

    expect(await evaluateGroupAlerts("g1", now)).toBe(0);
    expect(notifyMock).not.toHaveBeenCalled();
  });

  it("returns zero for a group that no longer exists", async () => {
    prismaMock.group.findUnique.mockResolvedValue(null);
    expect(await evaluateGroupAlerts("missing", now)).toBe(0);
  });
});
