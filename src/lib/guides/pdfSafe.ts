import type { Guide, GuideBlock } from "@/content/guides/types";

// Las fuentes estándar de PDF (Helvetica) solo tienen el juego de caracteres Latin-1 y unos pocos signos más.
const EXTRA_ALLOWED = new Set(["…", "“", "”", "‘", "’", "–", "—", "•", "€"]);

export function unsupportedChars(text: string): string[] {
  return [...new Set([...text].filter((char) => char.charCodeAt(0) > 255 && !EXTRA_ALLOWED.has(char)))];
}

function blockTexts(block: GuideBlock): string[] {
  switch (block.type) {
    case "p":
    case "heading":
      return [block.text];
    case "list":
      return block.items;
    case "steps":
      return block.items.flatMap((item) => [item.title, item.text ?? ""]);
    case "callout":
      return [block.title ?? "", block.text];
    case "table":
      return [...block.head, ...block.rows.flat()];
    case "legend":
      return block.items.flatMap((item) => [item.chip, item.text]);
    case "faq":
      return block.items.flatMap((item) => [item.q, item.a]);
  }
}

/** Todos los textos de una guía, en orden. */
export function guideTexts(guide: Guide): string[] {
  return [
    guide.title,
    guide.subtitle,
    guide.version,
    ...guide.sections.flatMap((section) => [section.title, section.intro ?? "", ...section.blocks.flatMap(blockTexts)]),
  ];
}

/** Falla si la guía usa un carácter que el PDF no puede dibujar (saldría como un cuadrado). */
export function assertPdfSafe(guide: Guide): void {
  const bad = unsupportedChars(guideTexts(guide).join("\n"));
  if (bad.length > 0) {
    throw new Error(`La guía usa caracteres que el PDF no soporta: ${bad.join(" ")}`);
  }
}
