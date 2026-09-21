import { describe, expect, it } from "vitest";
import {
  eventAppliesToGroup,
  eventVisibleToGroups,
  eventsOnDay,
  isNonClassType,
  isNotifiableType,
  parseScope,
} from "@/lib/events";

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

const monWed = { id: "g-mw", levelId: "lvl1", weekdays: [1, 3] };
const tueThu = { id: "g-tt", levelId: "lvl1", weekdays: [2, 4] };
const otherLevel = { id: "g-x", levelId: "lvl2", weekdays: [1, 3] };

const base = { date: day("2026-10-07"), endDate: null, groupId: null, levelId: null, matchWeekday: false };

describe("event visibility", () => {
  it("shows institute-wide events to everyone", () => {
    expect(eventVisibleToGroups(base, [])).toBe(true);
    expect(eventVisibleToGroups(base, [monWed])).toBe(true);
  });

  it("shows group events only to that group", () => {
    const event = { ...base, groupId: "g-mw" };
    expect(eventVisibleToGroups(event, [monWed])).toBe(true);
    expect(eventVisibleToGroups(event, [tueThu])).toBe(false);
    expect(eventVisibleToGroups(event, [])).toBe(false);
  });

  it("shows level events to every group of that level", () => {
    const event = { ...base, levelId: "lvl1" };
    expect(eventVisibleToGroups(event, [monWed])).toBe(true);
    expect(eventVisibleToGroups(event, [tueThu])).toBe(true);
    expect(eventVisibleToGroups(event, [otherLevel])).toBe(false);
  });

  it("with matchWeekday, a Wednesday event only reaches Monday/Wednesday groups", () => {
    const wednesday = { ...base, levelId: "lvl1", matchWeekday: true, date: day("2026-10-07") };
    expect(eventAppliesToGroup(wednesday, monWed)).toBe(true);
    expect(eventAppliesToGroup(wednesday, tueThu)).toBe(false);

    const thursday = { ...wednesday, date: day("2026-10-08") };
    expect(eventAppliesToGroup(thursday, tueThu)).toBe(true);
    expect(eventAppliesToGroup(thursday, monWed)).toBe(false);
  });

  it("shows a person the event if any of their groups matches", () => {
    const event = { ...base, levelId: "lvl2" };
    expect(eventVisibleToGroups(event, [monWed, otherLevel])).toBe(true);
  });
});

describe("event helpers", () => {
  it("finds the events that fall on a given day, including ranges", () => {
    const events = [
      { id: "exam", date: day("2026-10-07"), endDate: null },
      { id: "recess", date: day("2026-07-06"), endDate: day("2026-07-17") },
    ];
    expect(eventsOnDay(events, day("2026-10-07")).map((e) => e.id)).toEqual(["exam"]);
    expect(eventsOnDay(events, day("2026-07-10")).map((e) => e.id)).toEqual(["recess"]);
    expect(eventsOnDay(events, day("2026-08-01"))).toEqual([]);
  });

  it("treats holidays and recesses as non-class days that need no notification", () => {
    expect(isNonClassType("HOLIDAY")).toBe(true);
    expect(isNonClassType("NO_CLASSES")).toBe(true);
    expect(isNonClassType("EXAM")).toBe(false);
    expect(isNotifiableType("HOLIDAY")).toBe(false);
    expect(isNotifiableType("PRACTICAL")).toBe(true);
  });

  it("parses scope values", () => {
    expect(parseScope("institute")).toEqual({ kind: "institute" });
    expect(parseScope("level:abc")).toEqual({ kind: "level", id: "abc" });
    expect(parseScope("group:xyz")).toEqual({ kind: "group", id: "xyz" });
    expect(parseScope("group:")).toBeNull();
    expect(parseScope("everyone")).toBeNull();
  });
});
