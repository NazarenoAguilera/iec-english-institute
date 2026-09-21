import { describe, expect, it } from "vitest";
import { chooseAlert, findTriggers, type HeldSession } from "@/lib/attendance/alerts";

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

function sessions(dates: string[]): HeldSession[] {
  return dates.map((d) => ({ id: `s-${d}`, date: day(d) }));
}
const ids = (...dates: string[]) => new Set(dates.map((d) => `s-${d}`));

// Grupo de lunes y miércoles en octubre de 2026.
const OCTOBER = ["2026-10-05", "2026-10-07", "2026-10-12", "2026-10-14", "2026-10-19", "2026-10-21", "2026-10-26", "2026-10-28"];

describe("findTriggers", () => {
  it("fires when a student misses 4 classes in a row", () => {
    const triggers = findTriggers(sessions(OCTOBER), ids(...OCTOBER.slice(0, 4)));
    expect(triggers).toEqual([{ reason: "CONSECUTIVE", month: "2026-10", date: day("2026-10-14") }]);
  });

  it("does not fire when attendance breaks the streak", () => {
    const absent = ids("2026-10-05", "2026-10-07", "2026-10-14", "2026-10-19");
    expect(findTriggers(sessions(OCTOBER), absent)).toEqual([]);
  });

  it("fires once per streak, not on every further absence", () => {
    const triggers = findTriggers(sessions(OCTOBER), ids(...OCTOBER.slice(0, 6)));
    expect(triggers.filter((t) => t.reason === "CONSECUTIVE")).toHaveLength(1);
  });

  it("fires when a student reaches 5 absences within a month, even if not consecutive", () => {
    const absent = ids("2026-10-05", "2026-10-12", "2026-10-14", "2026-10-21", "2026-10-28");
    const triggers = findTriggers(sessions(OCTOBER), absent);
    expect(triggers).toEqual([{ reason: "MONTHLY", month: "2026-10", date: day("2026-10-28") }]);
  });

  it("restarts the monthly count when the month changes", () => {
    const all = sessions(["2026-10-26", "2026-10-28", "2026-11-02", "2026-11-04"]);
    const triggers = findTriggers(all, new Set(all.map((s) => s.id)));
    expect(triggers.map((t) => t.reason)).toEqual(["CONSECUTIVE"]);
    expect(findTriggers(all, new Set(all.map((s) => s.id))).some((t) => t.reason === "MONTHLY")).toBe(false);
  });
});

describe("chooseAlert", () => {
  const today = day("2026-10-15");
  const base = { sessions: sessions(OCTOBER), today, active: true, alerts: [] as { month: string; createdAt: Date }[] };

  it("returns the recent trigger", () => {
    const alert = chooseAlert({ ...base, absentSessionIds: ids(...OCTOBER.slice(0, 4)) });
    expect(alert?.reason).toBe("CONSECUTIVE");
  });

  it("ignores triggers that are older than two weeks", () => {
    const alert = chooseAlert({ ...base, today: day("2026-11-20"), absentSessionIds: ids(...OCTOBER.slice(0, 4)) });
    expect(alert).toBeNull();
  });

  it("does nothing for students who were dropped", () => {
    const alert = chooseAlert({ ...base, active: false, absentSessionIds: ids(...OCTOBER.slice(0, 4)) });
    expect(alert).toBeNull();
  });

  it("sends at most one alert per month", () => {
    const alert = chooseAlert({
      ...base,
      absentSessionIds: ids(...OCTOBER.slice(0, 4)),
      alerts: [{ month: "2026-10", createdAt: day("2026-10-14") }],
    });
    expect(alert).toBeNull();
  });

  it("stops after three alerts if the student never comes back", () => {
    const sessionsWithTail = sessions([...OCTOBER, "2026-11-02", "2026-11-04", "2026-11-09", "2026-11-11"]);
    const everyone = new Set(sessionsWithTail.map((s) => s.id));
    const alert = chooseAlert({
      sessions: sessionsWithTail,
      absentSessionIds: everyone,
      today: day("2026-11-12"),
      active: true,
      alerts: [
        { month: "2026-08", createdAt: day("2026-08-20") },
        { month: "2026-09", createdAt: day("2026-09-20") },
        { month: "2026-10", createdAt: day("2026-10-20") },
      ],
    });
    expect(alert).toBeNull();
  });

  it("starts counting again after the student attends a class", () => {
    const withReturn = sessions(["2026-09-02", "2026-09-07", ...OCTOBER]);
    const alert = chooseAlert({
      sessions: withReturn,
      // Asistió el 2/9 y el 7/9, y después faltó a todo octubre.
      absentSessionIds: ids(...OCTOBER),
      today: day("2026-10-28"),
      active: true,
      alerts: [
        { month: "2026-06", createdAt: day("2026-06-10") },
        { month: "2026-07", createdAt: day("2026-07-10") },
        { month: "2026-08", createdAt: day("2026-08-10") },
      ],
    });
    expect(alert?.month).toBe("2026-10");
  });

  it("counts justified absences like any other", () => {
    // La justificación es solo informativa: para las reglas todas son faltas.
    const alert = chooseAlert({ ...base, absentSessionIds: ids(...OCTOBER.slice(0, 4)) });
    expect(alert).not.toBeNull();
  });
});
