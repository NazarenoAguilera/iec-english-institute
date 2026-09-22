import { describe, expect, it } from "vitest";
import { MATRICULA_PREFIX, generateMatriculaCode, normalizeMatriculaCode } from "./matriculaCode";

/** Bytes fijos para que el código generado sea predecible en los tests. */
const bytesFrom = (values: number[]) => () => Uint8Array.from(values);

describe("generateMatriculaCode", () => {
  it("arma el código con el prefijo del rol y ocho símbolos, sin más guiones", () => {
    const code = generateMatriculaCode(MATRICULA_PREFIX.TEACHER, bytesFrom([0, 1, 2, 3, 4, 5, 6, 7]));

    expect(code).toBe("PROF-01234567");
    expect(code).toMatch(/^PROF-[0-9A-Z]{8}$/);
  });

  it("usa el prefijo de administración cuando corresponde", () => {
    expect(generateMatriculaCode(MATRICULA_PREFIX.ADMIN, bytesFrom([31, 31, 31, 31, 31, 31, 31, 31]))).toBe(
      "ADM-ZZZZZZZZ"
    );
  });

  it("nunca usa letras que se confunden con números (I, L, O, U)", () => {
    for (let byte = 0; byte < 256; byte++) {
      const code = generateMatriculaCode(MATRICULA_PREFIX.ADMIN, bytesFrom(Array(8).fill(byte)));
      expect(code.slice(MATRICULA_PREFIX.ADMIN.length)).not.toMatch(/[ILOU]/);
    }
  });

  it("reparte los 32 símbolos por igual entre los 256 valores posibles de un byte", () => {
    const counts = new Map<string, number>();
    for (let byte = 0; byte < 256; byte++) {
      const symbol = generateMatriculaCode(MATRICULA_PREFIX.ADMIN, bytesFrom(Array(8).fill(byte)))[4];
      counts.set(symbol, (counts.get(symbol) ?? 0) + 1);
    }
    expect(counts.size).toBe(32);
    expect([...counts.values()].every((n) => n === 8)).toBe(true);
  });

  it("genera códigos distintos entre sí (con el azar de verdad)", () => {
    const codes = new Set(Array.from({ length: 500 }, () => generateMatriculaCode(MATRICULA_PREFIX.TEACHER)));
    expect(codes.size).toBe(500);
  });

  it("avisa si el generador de azar devuelve menos bytes de los necesarios", () => {
    expect(() => generateMatriculaCode(MATRICULA_PREFIX.TEACHER, bytesFrom([1, 2, 3]))).toThrow(/menos bytes/);
  });
});

describe("normalizeMatriculaCode", () => {
  it("acepta el código escrito de cualquier forma: minúsculas, espacios o guiones de más", () => {
    // Todas estas son la misma matrícula: así la persona puede copiarla, dictarla o tipearla a mano.
    for (const typed of [
      "PROF-7K2QM9XT",
      "  prof-7k2qm9xt ",
      "prof-7k2q-m9xt",
      "PROF-7K2Q M9XT",
      "prof 7k2q m9xt",
      "PROF7K2QM9XT",
    ]) {
      expect(normalizeMatriculaCode(typed)).toBe("PROF-7K2QM9XT");
    }
  });

  it("corrige las confusiones al dictar: I y L son 1, O es 0", () => {
    expect(normalizeMatriculaCode("ADM-I23L45O6")).toBe("ADM-12314506");
  });

  it("no toca la O del prefijo PROF-, que es parte del nombre", () => {
    expect(normalizeMatriculaCode("prof-abcdefgh")).toBe("PROF-ABCDEFGH");
    expect(normalizeMatriculaCode("PROF-O0O01111")).toBe("PROF-00001111");
  });

  it("deja igual los códigos correlativos viejos, que siguen siendo válidos", () => {
    expect(normalizeMatriculaCode("PROF-0001")).toBe("PROF-0001");
    expect(normalizeMatriculaCode("adm-0002")).toBe("ADM-0002");
  });

  it("devuelve lo escrito (en mayúsculas) cuando no reconoce el prefijo, para no inventar un código", () => {
    expect(normalizeMatriculaCode(" hola mundo ")).toBe("HOLAMUNDO");
  });

  it("un código recién generado sobrevive a la normalización sin cambios", () => {
    for (let i = 0; i < 200; i++) {
      const code = generateMatriculaCode(MATRICULA_PREFIX.TEACHER);
      expect(normalizeMatriculaCode(code)).toBe(code);
    }
  });
});
