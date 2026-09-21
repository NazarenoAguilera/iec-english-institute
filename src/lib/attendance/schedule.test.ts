import { describe, expect, it } from "vitest";
import { classDatesInMonth, closedDaySet, isAttendanceOverdue } from "@/lib/attendance/schedule";
import { dateKey } from "@/lib/dates";

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

const bounds = { start: day("2026-03-02"), end: day("2026-12-15") };
const winterBreak = closedDaySet([{ date: day("2026-07-06"), endDate: day("2026-07-17") }]);

describe("closedDaySet", () => {
  it("expands ranges and keeps single days", () => {
    const closed = closedDaySet([
      { date: day("2026-07-06"), endDate: day("2026-07-08") },
      { date: day("2026-10-12"), endDate: null },
    ]);
    expect([...closed].sort()).toEqual(["2026-07-06", "2026-07-07", "2026-07-08", "2026-10-12"]);
  });
});

describe("classDatesInMonth", () => {
  it("lists a Monday/Wednesday group's class days and skips holidays", () => {
    const closed = closedDaySet([{ date: day("2026-10-12"), endDate: null }]);
    const dates = classDatesInMonth({ year: 2026, month: 9, weekdays: [1, 3], closed, bounds });
    expect(dates.map(dateKey)).toEqual([
      "2026-10-05",
      "2026-10-07",
      "2026-10-14",
      "2026-10-19",
      "2026-10-21",
      "2026-10-26",
      "2026-10-28",
    ]);
  });

  it("skips the winter break and days outside the school year", () => {
    const july = classDatesInMonth({ year: 2026, month: 6, weekdays: [1, 3], closed: winterBreak, bounds });
    expect(july.map(dateKey)).toEqual(["2026-07-01", "2026-07-20", "2026-07-22", "2026-07-27", "2026-07-29"]);

    const january = classDatesInMonth({ year: 2026, month: 0, weekdays: [1, 3], closed: new Set(), bounds });
    expect(january).toEqual([]);
  });

  it("works without configured school-year bounds", () => {
    const dates = classDatesInMonth({ year: 2026, month: 9, weekdays: [6], closed: new Set(), bounds: null });
    expect(dates.map(dateKey)).toEqual(["2026-10-03", "2026-10-10", "2026-10-17", "2026-10-24", "2026-10-31"]);
  });
});

describe("isAttendanceOverdue", () => {
  const params = { weekdays: [1, 3], closed: new Set<string>(), bounds };

  it("is overdue after more than two weeks without loading attendance", () => {
    expect(isAttendanceOverdue({ ...params, lastRecorded: day("2026-09-20"), today: day("2026-10-06") })).toBe(true);
  });

  it("is not overdue within two weeks", () => {
    expect(isAttendanceOverdue({ ...params, lastRecorded: day("2026-09-25"), today: day("2026-10-06") })).toBe(false);
  });

  it("does not count the winter break against the teacher", () => {
    // Última carga el 3 de julio; vuelven el 20: solo pasaron días hábiles de julio.
    expect(
      isAttendanceOverdue({ ...params, closed: winterBreak, lastRecorded: day("2026-07-03"), today: day("2026-07-22") })
    ).toBe(false);
  });

  it("does not remind on a holiday or outside the school year", () => {
    const closed = closedDaySet([{ date: day("2026-10-12"), endDate: null }]);
    expect(isAttendanceOverdue({ ...params, closed, lastRecorded: day("2026-09-20"), today: day("2026-10-12") })).toBe(false);
    expect(isAttendanceOverdue({ ...params, lastRecorded: day("2026-12-01"), today: day("2027-01-20") })).toBe(false);
  });

  it("stays quiet when the school year is not configured", () => {
    expect(
      isAttendanceOverdue({ ...params, bounds: null, lastRecorded: day("2026-09-01"), today: day("2026-10-06") })
    ).toBe(false);
  });

  it("requires at least one class since the last record", () => {
    // Grupo de lunes con todos los lunes sin clases: hay más de 14 días hábiles pero ninguna clase.
    const noMondays = closedDaySet([
      { date: day("2026-09-21"), endDate: null },
      { date: day("2026-09-28"), endDate: null },
      { date: day("2026-10-05"), endDate: null },
    ]);
    expect(
      isAttendanceOverdue({
        weekdays: [1],
        closed: noMondays,
        bounds,
        lastRecorded: day("2026-09-14"),
        today: day("2026-10-06"),
      })
    ).toBe(false);
  });
});
