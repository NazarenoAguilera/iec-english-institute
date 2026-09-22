import { randomBytes as nodeRandomBytes } from "node:crypto";

/**
 * Códigos de matrícula del equipo.
 *
 * Antes eran correlativos (PROF-0001, PROF-0002…). Como el registro es público, quien adivinara el
 * siguiente número podía crearse una cuenta de profesor y ver los datos de los alumnos. Ahora la
 * parte final es aleatoria: probar códigos al azar deja de servir.
 *
 * El alfabeto es el de Crockford (base 32): no tiene I, L, O ni U, así que no se confunden con 1, 0
 * ni aparecen palabras por casualidad. Al validar, las letras que igual se suelen escribir mal
 * (I, L, O) se corrigen solas, para que dictar el código por teléfono no falle.
 */

/** 32 símbolos: 8 caracteres son 40 bits, más que suficiente para que no se adivinen. */
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const LENGTH = 8;

export const MATRICULA_PREFIX = {
  TEACHER: "PROF-",
  ADMIN: "ADM-",
} as const;

export type MatriculaPrefix = (typeof MATRICULA_PREFIX)[keyof typeof MATRICULA_PREFIX];

/**
 * Genera un código como "PROF-7K2QM9XT". El único guion es el del prefijo: así, al validar, da igual
 * si la persona lo escribe con guiones, con espacios o todo junto.
 * `randomBytes` se puede reemplazar en los tests; por defecto usa el generador seguro de Node.
 */
export function generateMatriculaCode(
  prefix: MatriculaPrefix,
  randomBytes: (size: number) => Uint8Array = nodeRandomBytes
): string {
  const bytes = randomBytes(LENGTH);
  if (bytes.length < LENGTH) {
    throw new Error("El generador de azar devolvió menos bytes de los pedidos");
  }

  let body = "";
  for (let i = 0; i < LENGTH; i++) {
    // 256 es múltiplo de 32, así que quedarse con los 5 bits bajos no favorece a ningún símbolo.
    body += ALPHABET[bytes[i] & 31];
  }

  return `${prefix}${body}`;
}

/**
 * Deja el código como se guardó, perdonando la forma en que se haya escrito: mayúsculas o minúsculas,
 * con espacios o guiones de más, y con las confusiones típicas al dictarlo resueltas (I y L son 1;
 * O es 0). Así "prof-7k2q m9xt", "PROF 7K2QM9XT" y "prof-7k2o-m9xt" llegan todas a "PROF-7K2QM9XT".
 *
 * El prefijo no se toca: "PROF-" tiene una O que es parte del nombre, no un cero.
 */
export function normalizeMatriculaCode(input: string): string {
  const clean = input.trim().toUpperCase().replace(/[\s_-]+/g, "");
  // El prefijo se compara sin su guion, porque recién se lo saca arriba.
  const prefix = Object.values(MATRICULA_PREFIX).find((p) => clean.startsWith(p.replace("-", "")));
  if (!prefix) return clean;

  const body = clean.slice(prefix.length - 1).replace(/[IL]/g, "1").replace(/O/g, "0");
  return `${prefix}${body}`;
}
