import { describe, expect, it } from "vitest";
import {
  ALL_GRADE_KEYS,
  PERIODS,
  formatGrade,
  isPassing,
  isValidGradeKey,
  normalizeGradeInput,
  parseGrade,
  periodForMonth,
} from "@/lib/grading";

describe("parseGrade", () => {
  it.each(["1", "5,5", "10", "9,8", "0", "7", "10,0", "1,0"])("accepts %s", (value) => {
    expect(parseGrade(value).ok).toBe(true);
  });

  it.each(["0,1", "0,5", "5,5555", "7,74", "10,1", "11", "-1", "abc", "5,", ",5", "1,,5"])(
    "rejects %s",
    (value) => {
      expect(parseGrade(value).ok).toBe(false);
    }
  );

  it("turns grades into tenths", () => {
    expect(parseGrade("8,5")).toEqual({ ok: true, tenths: 85 });
    expect(parseGrade("10")).toEqual({ ok: true, tenths: 100 });
    expect(parseGrade("1")).toEqual({ ok: true, tenths: 10 });
    expect(parseGrade("0")).toEqual({ ok: true, tenths: 0 });
    expect(parseGrade("9,8")).toEqual({ ok: true, tenths: 98 });
  });

  it("treats an empty cell as clearing the grade", () => {
    expect(parseGrade("")).toEqual({ ok: true, tenths: null });
    expect(parseGrade("   ")).toEqual({ ok: true, tenths: null });
  });

  it("accepts a dot as decimal separator by converting it to a comma", () => {
    expect(normalizeGradeInput("5.5")).toBe("5,5");
    expect(parseGrade("5.5")).toEqual({ ok: true, tenths: 55 });
  });
});

describe("formatGrade", () => {
  it("shows whole grades without decimals and decimals with a comma", () => {
    expect(formatGrade(100)).toBe("10");
    expect(formatGrade(70)).toBe("7");
    expect(formatGrade(85)).toBe("8,5");
    expect(formatGrade(0)).toBe("0");
    expect(formatGrade(98)).toBe("9,8");
  });
});

describe("passing grade", () => {
  it("passes from 7", () => {
    expect(isPassing(70)).toBe(true);
    expect(isPassing(69)).toBe(false);
    expect(isPassing(0)).toBe(false);
  });
});

describe("grade sheet layout", () => {
  it("has a module per month, with the midyear exam in July and the final in December", () => {
    expect(PERIODS.map((p) => p.id)).toEqual(["M1", "M2", "M3", "PARCIAL", "M4", "M5", "M6", "M7", "FINAL"]);
    expect(periodForMonth(3)?.id).toBe("M1");
    expect(periodForMonth(6)?.id).toBe("PARCIAL");
    expect(periodForMonth(11)?.id).toBe("FINAL");
    expect(periodForMonth(2)).toBeNull();
  });

  it("only grades written and oral in the key exams", () => {
    expect(PERIODS.find((p) => p.id === "PARCIAL")?.kinds).toEqual(["E", "O"]);
    expect(PERIODS.find((p) => p.id === "FINAL")?.kinds).toEqual(["E", "O"]);
    expect(PERIODS.find((p) => p.id === "M1")?.kinds).toEqual(["E", "O", "A", "TP"]);
  });

  it("recognizes only real cells", () => {
    expect(isValidGradeKey("M1:E")).toBe(true);
    expect(isValidGradeKey("PARCIAL:A")).toBe(false);
    expect(isValidGradeKey("CONF2")).toBe(true);
    expect(isValidGradeKey("M9:E")).toBe(false);
    expect(ALL_GRADE_KEYS).toHaveLength(7 * 4 + 2 * 2 + 4);
  });
});
