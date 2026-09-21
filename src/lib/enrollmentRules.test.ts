import { describe, expect, it } from "vitest";
import { enrollmentConflict } from "@/lib/enrollmentRules";

describe("enrollmentConflict", () => {
  it("allows the first enrollment", () => {
    expect(enrollmentConflict({ levelId: "first", kind: "REGULAR" }, [])).toBeNull();
  });

  it("blocks two English levels at the same time", () => {
    const message = enrollmentConflict({ levelId: "second", kind: "REGULAR" }, [
      { levelId: "first", kind: "REGULAR", groupName: "1st Year A" },
    ]);
    expect(message).toContain("1st Year A");
  });

  it("allows Conversation next to a regular English level", () => {
    expect(
      enrollmentConflict({ levelId: "conv", kind: "CONVERSATION" }, [
        { levelId: "first", kind: "REGULAR", groupName: "1st Year A" },
      ])
    ).toBeNull();
  });

  it("allows another language next to a regular English level", () => {
    expect(
      enrollmentConflict({ levelId: "ita", kind: "LANGUAGE" }, [
        { levelId: "first", kind: "REGULAR", groupName: "1st Year A" },
      ])
    ).toBeNull();
  });

  it("allows a regular level when the student only has Conversation and Italian", () => {
    expect(
      enrollmentConflict({ levelId: "first", kind: "REGULAR" }, [
        { levelId: "conv", kind: "CONVERSATION", groupName: "Conversation A" },
        { levelId: "ita", kind: "LANGUAGE", groupName: "Italiano" },
      ])
    ).toBeNull();
  });

  it("never allows two groups of the same level", () => {
    const message = enrollmentConflict({ levelId: "conv", kind: "CONVERSATION" }, [
      { levelId: "conv", kind: "CONVERSATION", groupName: "Conversation A" },
    ]);
    expect(message).toContain("mismo nivel");
  });
});
