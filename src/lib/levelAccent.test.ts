import { describe, expect, it } from "vitest";
import { levelAccentClass } from "./levelAccent";

const regular = (regularIndex: number, regularCount: number) =>
  levelAccentClass({ kind: "REGULAR", regularIndex, regularCount });

describe("levelAccentClass", () => {
  it("le da a Conversation y a los otros idiomas su propio tono, fuera de la escala", () => {
    const conversation = levelAccentClass({ kind: "CONVERSATION", regularIndex: 0, regularCount: 8 });
    const language = levelAccentClass({ kind: "LANGUAGE", regularIndex: 0, regularCount: 8 });

    expect(conversation).toBe("bg-teal-500");
    expect(language).toBe("bg-violet-500");
    expect(conversation).not.toBe(language);
  });

  it("no cambia el tono de Conversation según su posición, porque no es un escalón", () => {
    const posiciones = [0, 3, 7].map((i) => levelAccentClass({ kind: "CONVERSATION", regularIndex: i, regularCount: 8 }));
    expect(new Set(posiciones).size).toBe(1);
  });

  it("arranca claro en el primer nivel y termina oscuro en el último", () => {
    expect(regular(0, 8)).toBe("bg-brand-300");
    expect(regular(7, 8)).toBe("bg-brand-800");
  });

  it("nunca retrocede de tono al avanzar de nivel", () => {
    const peso = (clase: string) => Number(clase.replace("bg-brand-", ""));
    const count = 8;
    const pesos = Array.from({ length: count }, (_, i) => peso(regular(i, count)));
    for (let i = 1; i < pesos.length; i++) {
      expect(pesos[i]).toBeGreaterThanOrEqual(pesos[i - 1]);
    }
  });

  it("usa el tono del logo cuando hay un solo nivel regular", () => {
    expect(regular(0, 1)).toBe("bg-brand-600");
  });

  it("aguanta índices fuera de rango sin romperse", () => {
    expect(regular(-3, 8)).toBe("bg-brand-300");
    expect(regular(99, 8)).toBe("bg-brand-800");
  });

  it("reparte la escala incluso con menos niveles que escalones", () => {
    expect(regular(0, 3)).toBe("bg-brand-300");
    expect(regular(2, 3)).toBe("bg-brand-800");
  });
});
