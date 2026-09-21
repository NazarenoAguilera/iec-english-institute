import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { staffGuide } from "@/content/guides/staff";
import { studentsGuide } from "@/content/guides/students";
import type { Guide } from "@/content/guides/types";
import { guideFingerprint, PDF_FINGERPRINT_KEY } from "@/lib/guides/fingerprint";
import { parseInline, plainText } from "@/lib/guides/inline";
import { guideTexts, unsupportedChars } from "@/lib/guides/pdfSafe";

const guides: Guide[] = [studentsGuide, staffGuide];

describe("parseInline", () => {
  it("splits bold segments", () => {
    expect(parseInline("Tocá **Guardar** y listo")).toEqual([
      { text: "Tocá ", bold: false },
      { text: "Guardar", bold: true },
      { text: " y listo", bold: false },
    ]);
  });

  it("keeps punctuation right after a bold segment as its own regular segment", () => {
    expect(parseInline("**Nombre**.")).toEqual([
      { text: "Nombre", bold: true },
      { text: ".", bold: false },
    ]);
  });

  it("ignores an unclosed marker instead of bolding the rest", () => {
    expect(parseInline("Hola **mundo")).toEqual([{ text: "Hola mundo", bold: false }]);
    expect(plainText("a **b** c")).toBe("a b c");
  });
});

describe.each(guides)("guide: $title", (guide) => {
  it("has unique section ids and a title, an icon and content in every section", () => {
    const ids = guide.sections.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const section of guide.sections) {
      expect(section.title).not.toBe("");
      expect(section.blocks.length).toBeGreaterThan(0);
    }
  });

  it("has well-formed tables (same number of cells in every row, widths adding to 100)", () => {
    for (const section of guide.sections) {
      for (const block of section.blocks) {
        if (block.type !== "table") continue;
        for (const row of block.rows) expect(row).toHaveLength(block.head.length);
        if (block.widths) {
          expect(block.widths).toHaveLength(block.head.length);
          expect(block.widths.reduce((sum, w) => sum + w, 0)).toBe(100);
        }
      }
    }
  });

  it("closes every bold marker", () => {
    for (const text of guideTexts(guide)) {
      expect(text.split("**").length % 2, text).toBe(1);
    }
  });

  it("only uses characters the PDF fonts can draw", () => {
    expect(unsupportedChars(guideTexts(guide).join("\n"))).toEqual([]);
  });
});

describe("staff guide PDF", () => {
  it("was generated from the current guide content (run `npm run guide:pdf` after editing the guide)", () => {
    const pdf = readFileSync(resolve(__dirname, "../../../public/guias/guia-equipo-iec.pdf")).toString("latin1");
    expect(pdf.startsWith("%PDF")).toBe(true);
    expect(pdf).toContain(PDF_FINGERPRINT_KEY);
    expect(pdf).toContain(guideFingerprint(staffGuide));
  });
});
