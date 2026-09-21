import { describe, expect, it, beforeEach, vi } from "vitest";
import type { DeepMockProxy } from "vitest-mock-extended";
import type { PrismaClient } from "@prisma/client";

vi.mock("@/lib/prisma");
vi.mock("@/lib/notify", () => ({ notifyRole: vi.fn(), notifyUsers: vi.fn() }));

import { prisma } from "@/lib/prisma";
import { notifyUsers } from "@/lib/notify";
import { sendAttendanceReminders } from "@/lib/jobs/attendanceReminders";

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;
const notifyMock = vi.mocked(notifyUsers);
// groupBy tiene un tipo generico que los mocks profundos no expresan bien.
const groupByMock = prismaMock.attendanceSession.groupBy as unknown as ReturnType<typeof vi.fn>;

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const now = new Date("2026-10-06T15:00:00Z");

const academicYear = { year: 2026, startDate: day("2026-03-02"), endDate: day("2026-12-15") };

function group(overrides: Record<string, unknown> = {}) {
  return {
    id: "g1",
    name: "1st Year A",
    teacherId: "t1",
    weekdays: [1, 3],
    createdAt: day("2026-03-01"),
    attendanceReminderAt: null,
    ...overrides,
  };
}

describe("sendAttendanceReminders", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.academicYear.findUnique.mockResolvedValue(academicYear as never);
    prismaMock.calendarEvent.findMany.mockResolvedValue([]);
    prismaMock.group.update.mockResolvedValue({} as never);
  });

  it("does nothing until the school year is configured", async () => {
    prismaMock.academicYear.findUnique.mockResolvedValue(null);

    expect(await sendAttendanceReminders(now)).toBe(0);
    expect(prismaMock.group.findMany).not.toHaveBeenCalled();
  });

  it("does nothing outside the school year", async () => {
    expect(await sendAttendanceReminders(new Date("2026-01-20T15:00:00Z"))).toBe(0);
  });

  it("reminds the teacher when the last load was more than two weeks ago", async () => {
    prismaMock.group.findMany.mockResolvedValue([group()] as never);
    groupByMock.mockResolvedValue([
      { groupId: "g1", _max: { updatedAt: new Date("2026-09-20T15:00:00Z") } },
    ]);

    const reminded = await sendAttendanceReminders(now);

    expect(reminded).toBe(1);
    expect(notifyMock).toHaveBeenCalledWith(
      ["t1"],
      "ATTENDANCE_REMINDER",
      expect.stringContaining("Falta cargar la asistencia de 1st Year A"),
      "/lobby/grupos/g1/asistencia",
      { expiresAt: expect.any(Date) }
    );
    expect(prismaMock.group.update).toHaveBeenCalledWith({ where: { id: "g1" }, data: { attendanceReminderAt: now } });
  });

  it("stays quiet when attendance is recent", async () => {
    prismaMock.group.findMany.mockResolvedValue([group()] as never);
    groupByMock.mockResolvedValue([
      { groupId: "g1", _max: { updatedAt: new Date("2026-10-01T15:00:00Z") } },
    ] as never);

    expect(await sendAttendanceReminders(now)).toBe(0);
    expect(notifyMock).not.toHaveBeenCalled();
  });

  it("does not remind again within a week", async () => {
    prismaMock.group.findMany.mockResolvedValue([
      group({ attendanceReminderAt: new Date("2026-10-03T15:00:00Z") }),
    ] as never);
    groupByMock.mockResolvedValue([] as never);

    expect(await sendAttendanceReminders(now)).toBe(0);
  });

  it("counts from the group's creation date when nothing was ever loaded", async () => {
    prismaMock.group.findMany.mockResolvedValue([group({ createdAt: day("2026-09-01") })] as never);
    groupByMock.mockResolvedValue([] as never);

    expect(await sendAttendanceReminders(now)).toBe(1);
  });
});
