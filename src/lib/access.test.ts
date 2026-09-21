import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma");

import { currentYear } from "@/lib/access";

describe("currentYear", () => {
  it("still returns the old year on New Year's Eve evening in Argentina (UTC is already the next year)", () => {
    // 31/12 22:00 en Argentina (UTC-3) = 01/01 01:00 UTC.
    expect(currentYear(new Date("2027-01-01T01:00:00.000Z"))).toBe(2026);
  });

  it("switches at midnight Argentina time", () => {
    expect(currentYear(new Date("2027-01-01T03:00:00.000Z"))).toBe(2027);
  });
});
