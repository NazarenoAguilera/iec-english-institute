import { describe, expect, it } from "vitest";
import { dueFeeNotices, renderTemplate, TEMPLATE_INFO, TEMPLATE_KEYS } from "@/lib/notices";

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const templates = (iso: string) => dueFeeNotices(day(iso)).map((n) => n.template);

describe("dueFeeNotices", () => {
  it("sends the first fee notice on day 1 of each month from March to December", () => {
    expect(templates("2026-03-01")).toEqual(["FEE_FIRST"]);
    expect(templates("2026-05-01")).toEqual(["FEE_FIRST"]);
    expect(templates("2026-12-01")).toContain("FEE_FIRST");
  });

  it("sends the reminder on day 7", () => {
    expect(templates("2026-04-07")).toEqual(["FEE_SECOND"]);
    expect(templates("2026-10-07")).toEqual(["FEE_SECOND"]);
  });

  it("adds the final exam fee notice on day 1 from September to December only", () => {
    expect(templates("2026-08-01")).toEqual(["FEE_FIRST"]);
    expect(templates("2026-09-01")).toEqual(["FEE_FIRST", "EXAM_FEE"]);
    expect(templates("2026-10-01")).toEqual(["FEE_FIRST", "EXAM_FEE"]);
    expect(templates("2026-11-01")).toEqual(["FEE_FIRST", "EXAM_FEE"]);
    expect(templates("2026-12-01")).toEqual(["FEE_FIRST", "EXAM_FEE"]);
  });

  it("sends nothing in January and February", () => {
    expect(templates("2026-01-01")).toEqual([]);
    expect(templates("2026-02-07")).toEqual([]);
  });

  it("sends nothing on the other days of the month", () => {
    expect(templates("2026-10-15")).toEqual([]);
    expect(templates("2026-10-25")).toEqual([]);
  });

  it("still catches up if the job failed for a day or two", () => {
    expect(templates("2026-10-02")).toEqual(["FEE_FIRST", "EXAM_FEE"]);
    expect(templates("2026-10-08")).toEqual(["FEE_SECOND"]);
  });

  it("uses a different key each month so notices are not repeated", () => {
    const october = dueFeeNotices(day("2026-10-01"))[0].logKey;
    const november = dueFeeNotices(day("2026-11-01"))[0].logKey;
    expect(october).toBe("fee1-2026-10");
    expect(november).toBe("fee1-2026-11");
  });

  it("expires fee notices at midnight of the 10th (Argentina) and the exam notice after two weeks", () => {
    const [fee, exam] = dueFeeNotices(day("2026-10-01"));
    expect(fee.expiresAt.toISOString()).toBe("2026-10-11T03:00:00.000Z");
    expect(exam.expiresAt.toISOString()).toBe("2026-10-15T00:00:00.000Z");
  });

  it("uses the right notification types", () => {
    const [fee, exam] = dueFeeNotices(day("2026-10-01"));
    expect(fee.type).toBe("FEE_REMINDER");
    expect(exam.type).toBe("EXAM_FEE_REMINDER");
  });
});

describe("renderTemplate", () => {
  it("replaces {mes} with the month name", () => {
    expect(renderTemplate("La cuota de {mes} vence el 10.", 9)).toBe("La cuota de octubre vence el 10.");
    expect(renderTemplate("Cuota {MES} y {mes}", 2)).toBe("Cuota marzo y marzo");
  });

  it("leaves text without placeholders alone", () => {
    expect(renderTemplate("Hola", 0)).toBe("Hola");
  });

  it("ships a default text for every notice", () => {
    for (const key of TEMPLATE_KEYS) {
      expect(TEMPLATE_INFO[key].defaultBody.length).toBeGreaterThan(20);
    }
  });
});
