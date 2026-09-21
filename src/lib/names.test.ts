import { describe, expect, it } from "vitest";
import { compareByLastName, fullName, initials, normalizeName, parseRosterLine } from "@/lib/names";
import { formatSchedule, formatWeekdays, isValidTime } from "@/lib/schedule";

describe("names", () => {
  it("normalizes accents, case and spacing for comparisons", () => {
    expect(normalizeName("  Pérez   AGUSTÍN ")).toBe("perez agustin");
  });

  it("builds a full name without extra spaces", () => {
    expect(fullName("Julieta ", " Campanello")).toBe("Julieta Campanello");
  });

  it("sorts by last name, then first name, ignoring accents", () => {
    const people = [
      { lastName: "Rincón", firstName: "Franco" },
      { lastName: "Pérez", firstName: "Agustín" },
      { lastName: "Campanello", firstName: "Julieta" },
      { lastName: "Pérez", firstName: "Ana" },
    ];
    expect(people.sort(compareByLastName).map((p) => `${p.lastName} ${p.firstName}`)).toEqual([
      "Campanello Julieta",
      "Pérez Agustín",
      "Pérez Ana",
      "Rincón Franco",
    ]);
  });

  it("builds initials", () => {
    expect(initials("Nazareno Aguilera")).toBe("NA");
    expect(initials("")).toBe("?");
  });

  it("parses roster lines from commas, tabs and semicolons", () => {
    expect(parseRosterLine("Campanello, Julieta")).toEqual({ lastName: "Campanello", firstName: "Julieta" });
    expect(parseRosterLine("Fioquetti\tNoelia")).toEqual({ lastName: "Fioquetti", firstName: "Noelia" });
    expect(parseRosterLine("Mercado; Victoria")).toEqual({ lastName: "Mercado", firstName: "Victoria" });
    expect(parseRosterLine("De la Fuente, Ana María")).toEqual({ lastName: "De la Fuente", firstName: "Ana María" });
  });

  it("rejects lines without both parts", () => {
    expect(parseRosterLine("Solo apellido")).toBeNull();
    expect(parseRosterLine("")).toBeNull();
  });
});

describe("schedule", () => {
  it("formats the class days", () => {
    expect(formatWeekdays([3, 1])).toBe("Lunes y Miércoles");
    expect(formatWeekdays([2])).toBe("Martes");
    expect(formatWeekdays([1, 3, 5])).toBe("Lunes, Miércoles y Viernes");
    expect(formatWeekdays([])).toBe("Sin días definidos");
  });

  it("appends the start time when there is one", () => {
    expect(formatSchedule([1, 3], "15:30")).toBe("Lunes y Miércoles · 15:30 hs");
    expect(formatSchedule([6], null)).toBe("Sábado");
  });

  it("validates HH:MM times", () => {
    expect(isValidTime("08:30")).toBe(true);
    expect(isValidTime("23:59")).toBe(true);
    expect(isValidTime("24:00")).toBe(false);
    expect(isValidTime("8:30")).toBe(false);
  });
});
