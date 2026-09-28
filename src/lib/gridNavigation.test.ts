import { describe, expect, it } from "vitest";
import { directionForKey, nextFocusableCell } from "./gridNavigation";

/** Grilla de 4 filas × 3 columnas con todas las celdas habilitadas. */
const grid = { rowCount: 4, columnCount: 3, canFocus: () => true };

describe("directionForKey", () => {
  it("reconoce las cuatro flechas", () => {
    expect(directionForKey("ArrowUp")).toBe("up");
    expect(directionForKey("ArrowDown")).toBe("down");
    expect(directionForKey("ArrowLeft")).toBe("left");
    expect(directionForKey("ArrowRight")).toBe("right");
  });

  it("ignora cualquier otra tecla", () => {
    for (const key of ["Enter", "a", "Tab", "Escape", " "]) {
      expect(directionForKey(key)).toBeNull();
    }
  });
});

describe("nextFocusableCell", () => {
  it("se mueve una celda en cada dirección", () => {
    const from = { ...grid, rowIndex: 1, columnIndex: 1 };
    expect(nextFocusableCell({ ...from, direction: "down" })).toEqual({ rowIndex: 2, columnIndex: 1 });
    expect(nextFocusableCell({ ...from, direction: "up" })).toEqual({ rowIndex: 0, columnIndex: 1 });
    expect(nextFocusableCell({ ...from, direction: "right" })).toEqual({ rowIndex: 1, columnIndex: 2 });
    expect(nextFocusableCell({ ...from, direction: "left" })).toEqual({ rowIndex: 1, columnIndex: 0 });
  });

  it("devuelve null en cada borde, para no comerse la tecla", () => {
    expect(nextFocusableCell({ ...grid, rowIndex: 0, columnIndex: 0, direction: "up" })).toBeNull();
    expect(nextFocusableCell({ ...grid, rowIndex: 0, columnIndex: 0, direction: "left" })).toBeNull();
    expect(nextFocusableCell({ ...grid, rowIndex: 3, columnIndex: 2, direction: "down" })).toBeNull();
    expect(nextFocusableCell({ ...grid, rowIndex: 3, columnIndex: 2, direction: "right" })).toBeNull();
  });

  it("saltea las filas deshabilitadas en lugar de frenarse", () => {
    // La fila 1 y la 2 son alumnos dados de baja.
    const canFocus = (row: number) => row !== 1 && row !== 2;
    expect(nextFocusableCell({ ...grid, canFocus, rowIndex: 0, columnIndex: 0, direction: "down" })).toEqual({
      rowIndex: 3,
      columnIndex: 0,
    });
  });

  it("saltea las columnas deshabilitadas", () => {
    // La columna 1 es una fecha futura.
    const canFocus = (_row: number, column: number) => column !== 1;
    expect(nextFocusableCell({ ...grid, canFocus, rowIndex: 0, columnIndex: 0, direction: "right" })).toEqual({
      rowIndex: 0,
      columnIndex: 2,
    });
  });

  it("devuelve null si no queda ninguna celda habilitada en esa dirección", () => {
    const canFocus = (row: number) => row === 0;
    expect(nextFocusableCell({ ...grid, canFocus, rowIndex: 0, columnIndex: 0, direction: "down" })).toBeNull();
  });

  it("no se mueve en diagonal ni cambia de fila al llegar al final de una columna", () => {
    const result = nextFocusableCell({ ...grid, rowIndex: 3, columnIndex: 1, direction: "down" });
    expect(result).toBeNull();
  });
});
