import { describe, expect, it } from "vitest";
import {
  addDays,
  buildMonthGrid,
  dateKey,
  dayInRange,
  formatDateEs,
  formatDateShort,
  parseDateInput,
  parseMonthParam,
  shiftMonth,
  todayArgentina,
  weekdayOf,
} from "@/lib/dates";

describe("parseDateInput", () => {
  it("parses a valid YYYY-MM-DD as midnight UTC", () => {
    expect(parseDateInput("2026-10-05")?.toISOString()).toBe("2026-10-05T00:00:00.000Z");
  });

  it("rejects malformed and impossible dates", () => {
    expect(parseDateInput("05/10/2026")).toBeNull();
    expect(parseDateInput("2026-02-30")).toBeNull();
    expect(parseDateInput("2026-13-01")).toBeNull();
    expect(parseDateInput("")).toBeNull();
  });
});

describe("todayArgentina", () => {
  it("uses the Argentine calendar day, not the UTC one", () => {
    // 01:30 UTC del 6 de octubre todavia es 5 de octubre en Buenos Aires (UTC-3).
    expect(dateKey(todayArgentina(new Date("2026-10-06T01:30:00Z")))).toBe("2026-10-05");
    expect(dateKey(todayArgentina(new Date("2026-10-06T15:00:00Z")))).toBe("2026-10-06");
  });
});

describe("date helpers", () => {
  it("numbers weekdays from Monday=1 to Sunday=7", () => {
    expect(weekdayOf(new Date("2026-10-05T00:00:00Z"))).toBe(1); // lunes
    expect(weekdayOf(new Date("2026-10-07T00:00:00Z"))).toBe(3); // miercoles
    expect(weekdayOf(new Date("2026-10-11T00:00:00Z"))).toBe(7); // domingo
  });

  it("adds days across month boundaries", () => {
    expect(dateKey(addDays(new Date("2026-10-31T00:00:00Z"), 1))).toBe("2026-11-01");
  });

  it("formats dates in Spanish", () => {
    const date = new Date("2026-10-07T00:00:00Z");
    expect(formatDateEs(date)).toBe("miércoles 7 de octubre");
    expect(formatDateShort(date)).toBe("07/10/2026");
  });

  it("checks whether a day falls in a range", () => {
    const start = new Date("2026-07-06T00:00:00Z");
    const end = new Date("2026-07-17T00:00:00Z");
    expect(dayInRange(new Date("2026-07-10T00:00:00Z"), start, end)).toBe(true);
    expect(dayInRange(new Date("2026-07-18T00:00:00Z"), start, end)).toBe(false);
    expect(dayInRange(start, start, null)).toBe(true);
  });
});

describe("months", () => {
  it("parses and shifts month params", () => {
    expect(parseMonthParam("2026-10")).toEqual({ year: 2026, month: 9 });
    expect(parseMonthParam("2026-13")).toBeNull();
    expect(parseMonthParam(undefined)).toBeNull();
    expect(shiftMonth(2026, 0, -1)).toEqual({ year: 2025, month: 11 });
    expect(shiftMonth(2026, 11, 1)).toEqual({ year: 2027, month: 0 });
  });

  it("builds Monday-first weeks that cover the whole month", () => {
    // Octubre 2026 arranca un jueves y tiene 31 dias.
    const weeks = buildMonthGrid(2026, 9);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(weeks[0].slice(0, 3)).toEqual([null, null, null]);
    expect(weeks[0][3]?.getUTCDate()).toBe(1);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
  });
});
