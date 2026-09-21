import { describe, expect, it } from "vitest";
import { sessionStillValid } from "@/lib/sessionVersion";

describe("sessionStillValid", () => {
  it("accepts a session with the same version as the account", () => {
    expect(sessionStillValid(0, 0)).toBe(true);
    expect(sessionStillValid(3, 3)).toBe(true);
  });

  it("rejects a session opened before the password was changed", () => {
    expect(sessionStillValid(0, 1)).toBe(false);
    expect(sessionStillValid(2, 3)).toBe(false);
  });

  it("keeps sessions opened before this control existed working (no number means version 0)", () => {
    expect(sessionStillValid(undefined, 0)).toBe(true);
    expect(sessionStillValid(undefined, 1)).toBe(false);
  });

  it("rejects the session of an account that no longer exists", () => {
    expect(sessionStillValid(0, undefined)).toBe(false);
  });
});
