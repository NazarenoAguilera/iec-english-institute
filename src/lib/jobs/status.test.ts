import { describe, expect, it } from "vitest";
import {
  failureMessage,
  jobHealth,
  parseRunResults,
  summarizeJobs,
  timeAgoEs,
} from "@/lib/jobs/status";

const now = new Date("2026-10-06T15:00:00Z");
const hoursAgo = (h: number) => new Date(now.getTime() - h * 3_600_000);

describe("summarizeJobs", () => {
  it("labels each job and keeps counts and errors", () => {
    const jobs = summarizeJobs({
      date: "2026-10-06",
      eventReminders: { ok: true, count: 2 },
      attendanceReminders: { ok: false, error: "x".repeat(500) },
      feeReminders: { ok: true, count: 0 },
      notificationCleanup: { ok: true, count: 7 },
    });

    expect(jobs.map((j) => j.key)).toEqual([
      "eventReminders",
      "attendanceReminders",
      "feeReminders",
      "notificationCleanup",
    ]);
    expect(jobs[0]).toMatchObject({ label: "Avisos de fechas de evaluación", ok: true, count: 2 });
    expect(jobs[1].ok).toBe(false);
    expect(jobs[1].error).toHaveLength(300);
  });

  it("skips jobs that are missing from the result", () => {
    expect(summarizeJobs({ eventReminders: { ok: true, count: 1 } })).toHaveLength(1);
  });
});

describe("jobHealth", () => {
  it("is never when nothing has run yet", () => {
    expect(jobHealth(null, now)).toBe("never");
  });

  it("is ok for a recent successful run and failed for a recent failed one", () => {
    expect(jobHealth({ startedAt: hoursAgo(3), ok: true }, now)).toBe("ok");
    expect(jobHealth({ startedAt: hoursAgo(3), ok: false }, now)).toBe("failed");
  });

  it("is stale after 36 hours, whatever the last result was", () => {
    expect(jobHealth({ startedAt: hoursAgo(35), ok: true }, now)).toBe("ok");
    expect(jobHealth({ startedAt: hoursAgo(37), ok: true }, now)).toBe("stale");
    expect(jobHealth({ startedAt: hoursAgo(37), ok: false }, now)).toBe("stale");
  });
});

describe("timeAgoEs", () => {
  it("uses the right unit and plural", () => {
    expect(timeAgoEs(new Date(now.getTime() - 20_000), now)).toBe("hace instantes");
    expect(timeAgoEs(new Date(now.getTime() - 60_000), now)).toBe("hace 1 minuto");
    expect(timeAgoEs(hoursAgo(1), now)).toBe("hace 1 hora");
    expect(timeAgoEs(hoursAgo(5), now)).toBe("hace 5 horas");
    expect(timeAgoEs(hoursAgo(48), now)).toBe("hace 2 días");
  });
});

describe("failureMessage", () => {
  it("names only the jobs that failed", () => {
    const jobs = summarizeJobs({
      eventReminders: { ok: true, count: 1 },
      feeReminders: { ok: false, error: "boom" },
    });
    expect(failureMessage(jobs)).toContain("Avisos de cuota y derecho de examen");
    expect(failureMessage(jobs)).not.toContain("fechas de evaluación");
  });
});

describe("parseRunResults", () => {
  it("returns null for data with an unexpected shape", () => {
    expect(parseRunResults(null)).toBeNull();
    expect(parseRunResults({ date: 5 })).toBeNull();
    expect(parseRunResults({ date: "2026-10-06", jobs: "no" })).toBeNull();
  });

  it("keeps only well-formed jobs", () => {
    const parsed = parseRunResults({
      date: "2026-10-06",
      jobs: [{ key: "a", label: "A", ok: true }, { key: "b" }, null],
    });
    expect(parsed?.jobs).toHaveLength(1);
  });
});
