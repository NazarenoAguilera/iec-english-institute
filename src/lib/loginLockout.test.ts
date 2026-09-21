import { describe, expect, it } from "vitest";
import { LOCKOUT_MINUTES, MAX_FAILED_ATTEMPTS, afterFailedAttempt, isLocked } from "@/lib/loginLockout";

const now = new Date("2026-10-06T15:00:00Z");

describe("afterFailedAttempt", () => {
  it("counts one more attempt without locking", () => {
    expect(afterFailedAttempt({ failedLoginAttempts: 1, lockedUntil: null }, now)).toEqual({
      failedLoginAttempts: 2,
      lockedUntil: null,
      locked: false,
    });
  });

  it("locks for the configured minutes on the last allowed attempt and resets the counter", () => {
    const state = afterFailedAttempt({ failedLoginAttempts: MAX_FAILED_ATTEMPTS - 1, lockedUntil: null }, now);
    expect(state).toEqual({
      failedLoginAttempts: 0,
      lockedUntil: new Date(now.getTime() + LOCKOUT_MINUTES * 60_000),
      locked: true,
    });
  });

  it("starts counting again after an old lock has expired", () => {
    const expired = new Date(now.getTime() - 1000);
    expect(afterFailedAttempt({ failedLoginAttempts: 0, lockedUntil: expired }, now)).toMatchObject({
      failedLoginAttempts: 1,
      locked: false,
    });
  });
});

describe("isLocked", () => {
  it("is true only while the lock is in the future", () => {
    expect(isLocked({ lockedUntil: null }, now)).toBe(false);
    expect(isLocked({ lockedUntil: new Date(now.getTime() - 1) }, now)).toBe(false);
    expect(isLocked({ lockedUntil: new Date(now.getTime() + 1) }, now)).toBe(true);
  });
});
