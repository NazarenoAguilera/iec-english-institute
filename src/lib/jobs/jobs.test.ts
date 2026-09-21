import { describe, expect, it, beforeEach, vi } from "vitest";
import type { DeepMockProxy } from "vitest-mock-extended";
import type { PrismaClient } from "@prisma/client";

vi.mock("@/lib/prisma");
vi.mock("@/lib/notify", () => ({ notifyRole: vi.fn(), notifyUsers: vi.fn() }));
vi.mock("@/lib/audience", () => ({ studentUserIdsForScope: vi.fn() }));

import { prisma } from "@/lib/prisma";
import { notifyUsers } from "@/lib/notify";
import { studentUserIdsForScope } from "@/lib/audience";
import { sendEventReminders } from "@/lib/jobs/eventReminders";
import { cleanUpNotifications } from "@/lib/jobs/cleanup";
import { runDailyJobs } from "@/lib/jobs/runDaily";

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;
const notifyMock = vi.mocked(notifyUsers);
const audienceMock = vi.mocked(studentUserIdsForScope);

const today = new Date("2026-10-06T00:00:00Z");

function event(overrides: Record<string, unknown> = {}) {
  return {
    id: "e1",
    title: "Examen de Present Perfect",
    type: "EXAM",
    date: new Date("2026-10-07T00:00:00Z"),
    endDate: null,
    groupId: "g1",
    levelId: null,
    matchWeekday: false,
    reminderSentAt: null,
    ...overrides,
  };
}

describe("sendEventReminders", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    audienceMock.mockResolvedValue(["s1"]);
    prismaMock.calendarEvent.update.mockResolvedValue({} as never);
  });

  it("looks for events happening tomorrow that were not reminded yet", async () => {
    prismaMock.calendarEvent.findMany.mockResolvedValue([]);

    await sendEventReminders(today);

    expect(prismaMock.calendarEvent.findMany).toHaveBeenCalledWith({
      where: { date: new Date("2026-10-07T00:00:00Z"), reminderSentAt: null },
    });
  });

  it("notifies the audience and marks the event as reminded", async () => {
    prismaMock.calendarEvent.findMany.mockResolvedValue([event()] as never);

    const sent = await sendEventReminders(today);

    expect(sent).toBe(1);
    expect(notifyMock).toHaveBeenCalledWith(
      ["s1"],
      "EVENT_REMINDER",
      "Mañana · Examen: Examen de Present Perfect (miércoles 7 de octubre)",
      "/lobby/calendario?mes=2026-10"
    );
    expect(prismaMock.calendarEvent.update).toHaveBeenCalledWith({
      where: { id: "e1" },
      data: { reminderSentAt: expect.any(Date) },
    });
  });

  it("skips holidays", async () => {
    prismaMock.calendarEvent.findMany.mockResolvedValue([event({ type: "HOLIDAY", groupId: null })] as never);

    const sent = await sendEventReminders(today);

    expect(sent).toBe(0);
    expect(notifyMock).not.toHaveBeenCalled();
  });
});

describe("cleanUpNotifications", () => {
  it("deletes expired notifications and very old ones", async () => {
    prismaMock.notification.deleteMany.mockResolvedValue({ count: 4 });
    const now = new Date("2026-10-06T15:00:00Z");

    const removed = await cleanUpNotifications(now);

    expect(removed).toBe(4);
    expect(prismaMock.notification.deleteMany).toHaveBeenCalledWith({
      where: { OR: [{ expiresAt: { lt: now } }, { createdAt: { lt: expect.any(Date) } }] },
    });
  });
});

describe("runDailyJobs", () => {
  it("keeps running the other jobs when one fails", async () => {
    prismaMock.calendarEvent.findMany.mockRejectedValue(new Error("db down"));
    prismaMock.notification.deleteMany.mockResolvedValue({ count: 2 });
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await runDailyJobs(new Date("2026-10-06T15:00:00Z"));

    expect(result.eventReminders).toEqual({ ok: false, error: "db down" });
    expect(result.notificationCleanup).toEqual({ ok: true, count: 2 });
    expect(result.date).toBe("2026-10-06");
    spy.mockRestore();
  });
});
