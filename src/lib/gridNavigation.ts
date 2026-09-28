export type GridDirection = "up" | "down" | "left" | "right";

const STEP: Record<GridDirection, { row: number; column: number }> = {
  up: { row: -1, column: 0 },
  down: { row: 1, column: 0 },
  left: { row: 0, column: -1 },
  right: { row: 0, column: 1 },
};

/** Flechas del teclado, ignorando cualquier otra tecla. */
export function directionForKey(key: string): GridDirection | null {
  if (key === "ArrowUp") return "up";
  if (key === "ArrowDown") return "down";
  if (key === "ArrowLeft") return "left";
  if (key === "ArrowRight") return "right";
  return null;
}

/**
 * Próxima celda a enfocar dentro de una grilla, avanzando en una dirección.
 *
 * Saltea las celdas que no se pueden editar (alumnos dados de baja, fechas futuras, días sin clase)
 * en lugar de frenar en la primera: quien carga notas espera que la flecha lo lleve a la próxima
 * casilla útil, no que se quede trabado sobre una fila deshabilitada. Devuelve `null` al llegar al
 * borde, para dejar que el navegador haga lo suyo con la tecla.
 */
export function nextFocusableCell({
  direction,
  rowIndex,
  columnIndex,
  rowCount,
  columnCount,
  canFocus,
}: {
  direction: GridDirection;
  rowIndex: number;
  columnIndex: number;
  rowCount: number;
  columnCount: number;
  canFocus: (rowIndex: number, columnIndex: number) => boolean;
}): { rowIndex: number; columnIndex: number } | null {
  const step = STEP[direction];
  let row = rowIndex + step.row;
  let column = columnIndex + step.column;

  while (row >= 0 && row < rowCount && column >= 0 && column < columnCount) {
    if (canFocus(row, column)) return { rowIndex: row, columnIndex: column };
    row += step.row;
    column += step.column;
  }

  return null;
}
