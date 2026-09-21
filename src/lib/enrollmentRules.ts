import type { LevelKind } from "@prisma/client";

export type ActiveEnrollmentInfo = { levelId: string; kind: LevelKind; groupName: string };

/**
 * Reglas de inscripcion: un alumno cursa un solo nivel de inglés regular a la
 * vez, pero puede sumar Conversation y otros idiomas. Nunca dos grupos del
 * mismo nivel.
 */
export function enrollmentConflict(
  target: { levelId: string; kind: LevelKind },
  active: ActiveEnrollmentInfo[]
): string | null {
  const sameLevel = active.find((e) => e.levelId === target.levelId);
  if (sameLevel) {
    return `Ya está inscripto en ${sameLevel.groupName}, que es del mismo nivel`;
  }

  if (target.kind === "REGULAR") {
    const otherRegular = active.find((e) => e.kind === "REGULAR");
    if (otherRegular) {
      return `Ya cursa ${otherRegular.groupName}. Un alumno no puede estar en dos niveles de inglés a la vez (solo Conversation u otro idioma)`;
    }
  }

  return null;
}
