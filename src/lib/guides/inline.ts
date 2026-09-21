export type InlineSegment = { text: string; bold: boolean };

/** "Tocá **Guardar** y listo" -> [{Tocá }, {Guardar, bold}, { y listo}]. Las negritas sin cerrar quedan como texto. */
export function parseInline(text: string): InlineSegment[] {
  const parts = text.split("**");
  if (parts.length % 2 === 0) return [{ text: text.replace(/\*\*/g, ""), bold: false }];

  return parts
    .map((part, index) => ({ text: part, bold: index % 2 === 1 }))
    .filter((segment) => segment.text !== "");
}

/** El texto sin marcas de negrita: sirve para tablas de contenido y pruebas. */
export function plainText(text: string): string {
  return parseInline(text)
    .map((segment) => segment.text)
    .join("");
}
