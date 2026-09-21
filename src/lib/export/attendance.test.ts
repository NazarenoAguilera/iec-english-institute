import { describe, expect, it } from "vitest";
import { buildAttendanceModel } from "@/lib/export/attendance";

const d = (key: string) => new Date(`${key}T00:00:00.000Z`);

const enrollments = [
  { id: "e2", status: "ACTIVE", student: { firstName: "Bruno", lastName: "Zapata" } },
  { id: "e1", status: "DROPPED", student: { firstName: "Ana", lastName: "Acosta" } },
];

describe("buildAttendanceModel", () => {
  const base = {
    group: { name: "Intermediate A", year: 2026, weekdays: [1] }, // lunes
    enrollments,
    closed: new Set<string>(),
    bounds: null,
    today: d("2026-03-16"),
  };

  it("lists every class day up to today, sorted, and never future ones", () => {
    const model = buildAttendanceModel({ ...base, sessions: [] });
    expect(model.columns.map((c) => c.date)).toEqual([
      "2026-01-05",
      "2026-01-12",
      "2026-01-19",
      "2026-01-26",
      "2026-02-02",
      "2026-02-09",
      "2026-02-16",
      "2026-02-23",
      "2026-03-02",
      "2026-03-09",
      "2026-03-16",
    ]);
  });

  it("marks absences and counts justified ones apart", () => {
    const model = buildAttendanceModel({
      ...base,
      bounds: { start: d("2026-03-01"), end: d("2026-12-15") },
      sessions: [
        { date: d("2026-03-02"), held: true, absences: [{ enrollmentId: "e2", justified: false }] },
        {
          date: d("2026-03-09"),
          held: true,
          absences: [
            { enrollmentId: "e2", justified: true },
            { enrollmentId: "e1", justified: false },
          ],
        },
      ],
    });

    expect(model.columns.map((c) => c.date)).toEqual(["2026-03-02", "2026-03-09", "2026-03-16"]);
    const [acosta, zapata] = model.rows;
    expect(acosta.name).toBe("Acosta, Ana");
    expect(acosta.dropped).toBe(true);
    expect(acosta.marks).toEqual(["", "A", ""]);
    expect(zapata.marks).toEqual(["A", "J", ""]);
    expect(zapata).toMatchObject({ unjustified: 1, justified: 1 });
  });

  it("does not count absences of a class that was not held, and flags the column", () => {
    const model = buildAttendanceModel({
      ...base,
      bounds: { start: d("2026-03-01"), end: d("2026-12-15") },
      sessions: [{ date: d("2026-03-02"), held: false, absences: [{ enrollmentId: "e2", justified: false }] }],
    });

    expect(model.columns[0]).toMatchObject({ date: "2026-03-02", held: false });
    const zapata = model.rows[1];
    expect(zapata.marks[0]).toBe("-");
    expect(zapata.unjustified).toBe(0);
  });

  it("includes extra classes recorded on a non-scheduled day and skips holidays", () => {
    const model = buildAttendanceModel({
      ...base,
      bounds: { start: d("2026-03-01"), end: d("2026-12-15") },
      closed: new Set(["2026-03-09"]),
      sessions: [{ date: d("2026-03-05"), held: true, absences: [] }],
    });

    expect(model.columns.map((c) => c.date)).toEqual(["2026-03-02", "2026-03-05", "2026-03-16"]);
  });
});
