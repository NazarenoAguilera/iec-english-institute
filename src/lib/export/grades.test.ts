import { describe, expect, it } from "vitest";
import { buildGradesModel, gradesColumns } from "@/lib/export/grades";

describe("gradesColumns", () => {
  it("mirrors the on-screen sheet: 4 grades + absences per month, 2 for parcial/final, then specials", () => {
    const ids = gradesColumns().map((c) => c.id);
    expect(ids.slice(0, 5)).toEqual(["M1:E", "M1:O", "M1:A", "M1:TP", "M1:I"]);
    expect(ids).toContain("PARCIAL:E");
    expect(ids).not.toContain("PARCIAL:A");
    expect(ids.slice(-4)).toEqual(["CONF1", "CONF2", "LEC1", "LEC2"]);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("buildGradesModel", () => {
  it("orders by last name and keeps grades in tenths with the retake flag", () => {
    const model = buildGradesModel({
      group: { name: "Basic 1", year: 2026 },
      enrollments: [
        { id: "e2", status: "ACTIVE", student: { firstName: "Bruno", lastName: "Zapata" }, grades: [] },
        {
          id: "e1",
          status: "DROPPED",
          student: { firstName: "Ana", lastName: "Acosta" },
          grades: [
            { key: "M1:E", value: 85, retaken: true },
            { key: "CONF1", value: 60, retaken: false },
          ],
        },
      ],
      absences: [],
    });

    expect(model.rows.map((r) => r.name)).toEqual(["Acosta, Ana", "Zapata, Bruno"]);
    expect(model.rows[0].dropped).toBe(true);
    expect(model.rows[0].cells["M1:E"]).toEqual({ tenths: 85, retaken: true });
    expect(model.rows[0].cells["CONF1"]).toEqual({ tenths: 60, retaken: false });
    expect(model.rows[1].cells["M1:E"]).toBeUndefined();
  });

  it("groups absences under the module of the month they happened in", () => {
    const model = buildGradesModel({
      group: { name: "Basic 1", year: 2026 },
      enrollments: [{ id: "e1", status: "ACTIVE", student: { firstName: "Ana", lastName: "Acosta" }, grades: [] }],
      absences: [
        { enrollmentId: "e1", date: new Date("2026-04-06T00:00:00.000Z") },
        { enrollmentId: "e1", date: new Date("2026-04-13T00:00:00.000Z") },
        { enrollmentId: "e1", date: new Date("2026-08-03T00:00:00.000Z") },
        { enrollmentId: "e1", date: new Date("2026-03-02T00:00:00.000Z") }, // marzo no tiene módulo
      ],
    });

    expect(model.rows[0].absences).toEqual({ M1: 2, M4: 1 });
  });
});
