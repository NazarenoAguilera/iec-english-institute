import type { IconName } from "@/components/Icon";

export type CalloutTone = "tip" | "warning" | "info";
export type ChipTone = "red" | "amber" | "emerald" | "sky" | "slate" | "orange" | "indigo";

/**
 * El contenido de las guías vive acá, como datos, para que la página web y el
 * PDF (scripts/build-guide-pdf.ts) muestren exactamente lo mismo. En los textos,
 * **así** se marca una negrita. No usar flechas ni símbolos raros: el PDF usa
 * fuentes estándar que no los tienen.
 */
export type GuideBlock =
  | { type: "p"; text: string }
  | { type: "heading"; text: string }
  | { type: "steps"; items: { title: string; text?: string }[] }
  | { type: "list"; items: string[] }
  | { type: "callout"; tone: CalloutTone; title?: string; text: string }
  | { type: "table"; head: string[]; rows: string[][]; widths?: number[] }
  | { type: "legend"; items: { chip: string; tone: ChipTone; text: string }[] }
  | { type: "faq"; items: { q: string; a: string }[] };

export type GuideSection = {
  id: string;
  title: string;
  icon: IconName;
  intro?: string;
  /** Solo lo usa la administración: se marca en la guía. */
  adminOnly?: boolean;
  blocks: GuideBlock[];
};

export type Guide = {
  slug: "alumnos" | "equipo";
  title: string;
  subtitle: string;
  /** Versión visible en la tapa del PDF. */
  version: string;
  sections: GuideSection[];
};
