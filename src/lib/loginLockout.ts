export const MAX_FAILED_ATTEMPTS = 5;
export const LOCKOUT_MINUTES = 15;

type LockState = { failedLoginAttempts: number; lockedUntil: Date | null };

export function isLocked(user: Pick<LockState, "lockedUntil">, now: Date): boolean {
  return user.lockedUntil !== null && user.lockedUntil > now;
}

/**
 * Qué guardar después de una contraseña incorrecta: suma un intento y, al llegar
 * al máximo, bloquea la cuenta unos minutos. Si un bloqueo anterior ya venció, el
 * conteo arranca de nuevo.
 */
export function afterFailedAttempt(user: LockState, now: Date): LockState & { locked: boolean } {
  const lockExpired = user.lockedUntil !== null && user.lockedUntil <= now;
  const attempts = lockExpired ? 1 : user.failedLoginAttempts + 1;
  const locked = attempts >= MAX_FAILED_ATTEMPTS;

  return {
    failedLoginAttempts: locked ? 0 : attempts,
    lockedUntil: locked ? new Date(now.getTime() + LOCKOUT_MINUTES * 60_000) : null,
    locked,
  };
}
