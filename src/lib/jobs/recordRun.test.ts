import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DeepMockProxy } from "vitest-mock-extended";
import type { PrismaClient } from "@prisma/client";

vi.mock("@/lib/prisma");
vi.mock("@/lib/notify", () => ({ notifyAdmins: vi.fn(), notifyUsers: vi.fn(), notifyRole: vi.fn() }));
vi.mock("@/lib/jobs/runDaily", () => ({ runDailyJobs: vi.fn() }));

import { prisma } from "@/lib/prisma";
import { notifyAdmins } from "@/lib/notify";
import { runDailyJobs } from "@/lib/jobs/runDaily";
import { runAndRecordDailyJobs } from "@/lib/jobs/recordRun";

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;
const notifyMock = vi.mocked(notifyAdmins);
const runMock = vi.mocked(runDailyJobs);

const okResults = {
  date: "2026-10-06",
  eventReminders: { ok: true as const, count: 1 },
  attendanceReminders: { ok: true as const, count: 0 },
  feeReminders: { ok: true as const, count: 0 },
  notificationCleanup: { ok: true as const, count: 3 },
};

describe("runAndRecordDailyJobs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.jobRun.create.mockResolvedValue({} as never);
    prismaMock.jobRun.deleteMany.mockResolvedValue({ count: 0 });
  });

  it("records a successful run and does not bother the admins", async () => {
    runMock.mockResolvedValue(okResults);

    const result = await runAndRecordDailyJobs(new Date("2026-10-06T15:00:00Z"));

    expect(result.ok).toBe(true);
    expect(prismaMock.jobRun.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ ok: true, results: expect.objectContaining({ date: "2026-10-06" }) }),
    });
    expect(notifyMock).not.toHaveBeenCalled();
  });

  it("notifies the admins in the platform when a job failed", async () => {
    runMock.mockResolvedValue({ ...okResults, feeReminders: { ok: false as const, error: "db down" } });

    const result = await runAndRecordDailyJobs(new Date("2026-10-06T15:00:00Z"));

    expect(result.ok).toBe(false);
    expect(prismaMock.jobRun.create).toHaveBeenCalledWith({ data: expect.objectContaining({ ok: false }) });
    expect(notifyMock).toHaveBeenCalledWith(
      "SYSTEM_ALERT",
      expect.stringContaining("Avisos de cuota y derecho de examen"),
      "/lobby/administracion/tareas",
      { expiresAt: expect.any(Date) },
    );
  });

  it("still finishes when saving the record or notifying fails", async () => {
    runMock.mockResolvedValue({ ...okResults, eventReminders: { ok: false as const, error: "x" } });
    prismaMock.jobRun.create.mockRejectedValue(new Error("no table"));
    notifyMock.mockRejectedValue(new Error("no notifications"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(runAndRecordDailyJobs()).resolves.toMatchObject({ ok: false });
    spy.mockRestore();
  });

  it("removes runs older than 90 days", async () => {
    runMock.mockResolvedValue(okResults);
    await runAndRecordDailyJobs(new Date("2026-10-06T15:00:00Z"));

    expect(prismaMock.jobRun.deleteMany).toHaveBeenCalledWith({
      where: { startedAt: { lt: new Date("2026-07-08T15:00:00Z") } },
    });
  });
});
