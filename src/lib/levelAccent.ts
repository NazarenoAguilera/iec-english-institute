import type { LevelKind } from "@prisma/client";

/**
 * Color de la barra de cada nivel.
 *
 * Antes era decorativo: un arreglo de cuatro gradientes que se repetía por posición en la grilla,
 * así que el color no decía nada y cambiaba si se reordenaban los niveles. Ahora significa algo.
 *
 * Los niveles regulares son una escalera —de Beginner a C1— y la barra se va profundizando a
 * medida que se sube, así que el color muestra cuánto se avanzó dentro de la carrera. Conversation
 * y los otros idiomas no son escalones de esa escalera: cursan en paralelo, y por eso tienen su
 * propio tono en lugar de un lugar en la escala.
 */

/** De claro a oscuro. Arranca en el 300 para que el primer nivel no quede invisible sobre blanco. */
const REGULAR_RAMP = [
  "bg-brand-300",
  "bg-brand-400",
  "bg-brand-500",
  "bg-brand-600",
  "bg-brand-700",
  "bg-brand-800",
] as const;

const CONVERSATION = "bg-teal-500";
const LANGUAGE = "bg-violet-500";

export function levelAccentClass({
  kind,
  regularIndex,
  regularCount,
}: {
  kind: LevelKind;
  /** Posición entre los niveles regulares, empezando en 0. Se ignora para los demás tipos. */
  regularIndex: number;
  /** Cuántos niveles regulares hay en total. */
  regularCount: number;
}): string {
  if (kind === "CONVERSATION") return CONVERSATION;
  if (kind === "LANGUAGE") return LANGUAGE;

  // Con un solo nivel regular no hay escalera que mostrar: se usa el tono del logo.
  if (regularCount <= 1) return "bg-brand-600";

  const position = Math.min(Math.max(regularIndex, 0), regularCount - 1);
  const step = Math.round((position / (regularCount - 1)) * (REGULAR_RAMP.length - 1));
  return REGULAR_RAMP[step];
}
