/**
 * Genera el PDF de la guía para profesores y administración a partir del mismo
 * contenido que muestra la web (src/content/guides/staff.ts).
 *
 *   npm run guide:pdf
 *
 * El PDF se guarda en public/guias/ y se sube al repositorio. Un test avisa si
 * el contenido cambió y falta regenerarlo.
 */
import PDFDocument from "pdfkit";
import { createWriteStream, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { staffGuide } from "../src/content/guides/staff";
import type { CalloutTone, ChipTone, GuideBlock, GuideSection } from "../src/content/guides/types";
import { guideFingerprint, PDF_FINGERPRINT_KEY } from "../src/lib/guides/fingerprint";
import { parseInline } from "../src/lib/guides/inline";
import { assertPdfSafe } from "../src/lib/guides/pdfSafe";

const OUTPUT = resolve(__dirname, "../public/guias/guia-equipo-iec.pdf");

const COLOR = {
  blue: "#1e3f8f",
  sky: "#0369a1",
  skyLight: "#e0f2fe",
  skyMid: "#0284c7",
  text: "#1e293b",
  body: "#334155",
  muted: "#64748b",
  line: "#cbd5e1",
  zebra: "#f8fafc",
  white: "#ffffff",
};

const CALLOUT: Record<CalloutTone, { bg: string; bar: string; title: string; label: string }> = {
  tip: { bg: "#ecfdf5", bar: "#10b981", title: "#047857", label: "Consejo" },
  info: { bg: "#eff6ff", bar: "#3b82f6", title: "#1d4ed8", label: "Importante" },
  warning: { bg: "#fffbeb", bar: "#f59e0b", title: "#b45309", label: "Atención" },
};

const CHIP: Record<ChipTone, { bg: string; fg: string }> = {
  red: { bg: "#fee2e2", fg: "#b91c1c" },
  amber: { bg: "#fef3c7", fg: "#b45309" },
  emerald: { bg: "#d1fae5", fg: "#047857" },
  sky: { bg: "#e0f2fe", fg: "#0369a1" },
  slate: { bg: "#e2e8f0", fg: "#475569" },
  orange: { bg: "#fed7aa", fg: "#1e293b" },
  indigo: { bg: "#e0e7ff", fg: "#4338ca" },
};

const PAGE = { width: 595.28, height: 841.89 };
const MARGIN = { left: 56, right: 56, top: 64, bottom: 68 };
const CONTENT_WIDTH = PAGE.width - MARGIN.left - MARGIN.right;
const BOTTOM = PAGE.height - MARGIN.bottom;

assertPdfSafe(staffGuide);

const doc = new PDFDocument({
  size: "A4",
  margins: MARGIN,
  bufferPages: true,
  info: {
    Title: staffGuide.title,
    Author: "IEC English Institute",
    Subject: "Manual de uso de la plataforma del instituto",
    Keywords: "guía, profesores, administración, IEC",
    [PDF_FINGERPRINT_KEY]: guideFingerprint(staffGuide),
  } as PDFKit.PDFDocumentOptions["info"],
});

mkdirSync(dirname(OUTPUT), { recursive: true });
doc.pipe(createWriteStream(OUTPUT));

const REGULAR = "Helvetica";
const BOLD = "Helvetica-Bold";

/* ---------- utilidades ---------- */

function ensure(height: number) {
  if (doc.y + height > BOTTOM) doc.addPage();
}

type Part = { text: string; bold: boolean };

/**
 * Parte un texto con **negritas** en palabras (pegando la puntuación a la
 * palabra que la precede) y las acomoda en renglones del ancho pedido. Se hace a
 * mano porque encadenar textos con fuentes distintas deja espacios de más.
 */
function layoutRich(text: string, width: number, size: number): Part[][][] {
  const words: Part[][] = [];
  let current: Part[] = [];
  for (const segment of parseInline(text)) {
    segment.text.split(/(\s+)/).forEach((piece) => {
      if (piece === "") return;
      if (/^\s+$/.test(piece)) {
        if (current.length > 0) words.push(current);
        current = [];
      } else {
        current.push({ text: piece, bold: segment.bold });
      }
    });
  }
  if (current.length > 0) words.push(current);

  const measure = (parts: Part[]) =>
    parts.reduce((sum, part) => sum + doc.font(part.bold ? BOLD : REGULAR).fontSize(size).widthOfString(part.text), 0);
  const space = doc.font(REGULAR).fontSize(size).widthOfString(" ");

  const lines: Part[][][] = [];
  let line: Part[][] = [];
  let lineWidth = 0;
  for (const word of words) {
    const wordWidth = measure(word);
    const needed = line.length === 0 ? wordWidth : lineWidth + space + wordWidth;
    if (line.length > 0 && needed > width) {
      lines.push(line);
      line = [word];
      lineWidth = wordWidth;
    } else {
      line.push(word);
      lineWidth = needed;
    }
  }
  if (line.length > 0) lines.push(line);
  return lines;
}

const lineHeight = (size: number, lineGap: number) => size * 1.18 + lineGap;

/** Alto exacto que ocupa un texto con negritas. */
function richHeight(text: string, width: number, size: number, lineGap = 2.5): number {
  return Math.max(layoutRich(text, width, size).length, 1) * lineHeight(size, lineGap) - lineGap;
}

function richText(text: string, x: number, y: number, width: number, size: number, color: string, lineGap = 2.5) {
  const lines = layoutRich(text, width, size);
  const step = lineHeight(size, lineGap);
  const space = doc.font(REGULAR).fontSize(size).widthOfString(" ");
  doc.fillColor(color);
  lines.forEach((line, row) => {
    let cursor = x;
    line.forEach((word, index) => {
      if (index > 0) cursor += space;
      for (const part of word) {
        doc.font(part.bold ? BOLD : REGULAR).fontSize(size).text(part.text, cursor, y + row * step, { lineBreak: false });
        cursor += doc.widthOfString(part.text);
      }
    });
  });
  doc.y = y + Math.max(lines.length, 1) * step - lineGap;
}

function drawLogo(x: number, y: number, height: number) {
  const s = height / 230;
  doc.save();
  doc.translate(x, y);
  doc.scale(s);
  doc.rect(0, 15, 150, 26).fill(COLOR.blue);
  doc.rect(0, 184, 150, 26).fill(COLOR.blue);
  doc.rect(0, 15, 30, 195).fill(COLOR.blue);
  doc.rect(70, 15, 28, 195).fill(COLOR.blue);
  doc.rect(70, 99, 80, 24).fill(COLOR.blue);
  doc.circle(255, 112, 95).fill("#c7cbd1");
  doc.save();
  doc.circle(255, 112, 95).clip();
  doc.path("M 205 45 C 222 38, 246 42, 252 60 C 257 74, 250 88, 234 93 C 218 98, 200 90, 196 74 C 194 62, 194 51, 205 45 Z").fill("#9ca3af");
  doc.path("M 232 90 C 248 92, 262 106, 259 132 C 257 156, 247 178, 234 180 C 222 182, 215 164, 217 138 C 219 114, 220 88, 232 90 Z").fill("#9ca3af");
  doc.path("M 302 72 C 316 66, 330 76, 327 92 C 324 104, 308 109, 297 100 C 288 93, 291 78, 302 72 Z").fill("#9ca3af");
  doc.path("M 285 155 C 293 152, 300 158, 297 166 C 294 173, 284 174, 280 167 C 277 161, 279 158, 285 155 Z").fill("#9ca3af");
  doc.restore();
  doc.path("M 329.9 170.6 A 95 95 0 1 1 329.9 53.4").lineWidth(28).stroke(COLOR.blue);
  doc.restore();
}

/* ---------- portada ---------- */

function cover() {
  drawLogo(MARGIN.left, 60, 44);
  doc.font(BOLD).fontSize(15).fillColor(COLOR.blue).text("IEC English Institute", MARGIN.left + 88, 72, { lineBreak: false });
  doc.font(REGULAR).fontSize(9.5).fillColor(COLOR.muted).text("Plataforma de clases", MARGIN.left + 88, 92, { lineBreak: false });

  const top = 210;
  const height = 300;
  const gradient = doc.linearGradient(MARGIN.left, top, PAGE.width - MARGIN.right, top + height);
  gradient.stop(0, COLOR.skyMid).stop(1, "#1e3a8a");
  doc.roundedRect(MARGIN.left, top, CONTENT_WIDTH, height, 18).fill(gradient);

  doc.font(BOLD).fontSize(10).fillColor("#bae6fd").text("MANUAL DE USO", MARGIN.left + 36, top + 44, { characterSpacing: 2 });
  doc.font(BOLD).fontSize(33).fillColor(COLOR.white).text(staffGuide.title, MARGIN.left + 36, top + 70, {
    width: CONTENT_WIDTH - 72,
    lineGap: 4,
  });
  const afterTitle = doc.y + 14;
  doc.font(REGULAR).fontSize(12.5).fillColor("#e0f2fe").text(staffGuide.subtitle, MARGIN.left + 36, afterTitle, {
    width: CONTENT_WIDTH - 90,
    lineGap: 3,
  });

  doc.font(BOLD).fontSize(10).fillColor(COLOR.body).text(`Versión ${staffGuide.version}`, MARGIN.left, top + height + 34);
  doc.font(REGULAR).fontSize(9.5).fillColor(COLOR.muted).text(
    "Para profesores y personal de administración. Las secciones marcadas como Solo administración son de uso exclusivo del personal con esos permisos.",
    MARGIN.left,
    top + height + 54,
    { width: CONTENT_WIDTH - 60, lineGap: 3 },
  );
}

/* ---------- bloques ---------- */

function sectionHeading(section: GuideSection, number: number) {
  ensure(130);
  const y = doc.y;
  doc.roundedRect(MARGIN.left, y, 30, 30, 8).fill(COLOR.sky);
  doc.font(BOLD).fontSize(14).fillColor(COLOR.white).text(String(number), MARGIN.left, y + 8, { width: 30, align: "center" });
  doc.font(BOLD).fontSize(18).fillColor(COLOR.text).text(section.title, MARGIN.left + 42, y + 5, {
    width: CONTENT_WIDTH - 42 - (section.adminOnly ? 130 : 0),
    lineBreak: true,
  });

  if (section.adminOnly) {
    const pillW = 118;
    doc.roundedRect(PAGE.width - MARGIN.right - pillW, y + 5, pillW, 20, 10).fill("#fef3c7");
    doc.font(BOLD).fontSize(8).fillColor("#b45309").text("SOLO ADMINISTRACIÓN", PAGE.width - MARGIN.right - pillW, y + 11, {
      width: pillW,
      align: "center",
      characterSpacing: 0.4,
    });
  }

  const ruleY = Math.max(doc.y, y + 34) + 6;
  doc.moveTo(MARGIN.left, ruleY).lineTo(PAGE.width - MARGIN.right, ruleY).lineWidth(1.2).strokeColor(COLOR.skyLight).stroke();
  doc.y = ruleY + 12;
  doc.x = MARGIN.left;
  if (section.intro) {
    const h = richHeight(section.intro, CONTENT_WIDTH, 10.5, 3);
    ensure(h + 8);
    richText(section.intro, MARGIN.left, doc.y, CONTENT_WIDTH, 10.5, COLOR.body, 3);
    doc.y += 12;
  }
}

function paragraph(text: string) {
  const h = richHeight(text, CONTENT_WIDTH, 10, 3);
  ensure(h + 6);
  richText(text, MARGIN.left, doc.y, CONTENT_WIDTH, 10, COLOR.body, 3);
  doc.y += 8;
}

function subheading(text: string) {
  ensure(60);
  doc.y += 6;
  doc.font(BOLD).fontSize(12).fillColor(COLOR.sky).text(text, MARGIN.left, doc.y, { width: CONTENT_WIDTH });
  doc.y += 6;
}

function bulletList(items: string[]) {
  const indent = 16;
  for (const item of items) {
    const h = richHeight(item, CONTENT_WIDTH - indent, 10, 3);
    ensure(h + 6);
    const y = doc.y;
    doc.circle(MARGIN.left + 4, y + 5.2, 2.2).fill(COLOR.skyMid);
    richText(item, MARGIN.left + indent, y, CONTENT_WIDTH - indent, 10, COLOR.body, 3);
    doc.y = y + h + 6;
  }
  doc.y += 4;
}

function steps(items: { title: string; text?: string }[]) {
  const indent = 34;
  items.forEach((item, index) => {
    doc.font(BOLD).fontSize(10.5);
    const titleH = doc.heightOfString(item.title, { width: CONTENT_WIDTH - indent });
    const textH = item.text ? richHeight(item.text, CONTENT_WIDTH - indent, 10, 3) : 0;
    const total = titleH + (item.text ? textH + 3 : 0);
    ensure(Math.max(total, 24) + 10);

    const y = doc.y;
    doc.circle(MARGIN.left + 12, y + 11, 11).fill(COLOR.sky);
    doc.font(BOLD).fontSize(10.5).fillColor(COLOR.white).text(String(index + 1), MARGIN.left, y + 6.5, { width: 24, align: "center" });
    doc.font(BOLD).fontSize(10.5).fillColor(COLOR.text).text(item.title, MARGIN.left + indent, y + 5, { width: CONTENT_WIDTH - indent });
    if (item.text) richText(item.text, MARGIN.left + indent, y + 5 + titleH + 3, CONTENT_WIDTH - indent, 10, COLOR.body, 3);
    doc.y = y + Math.max(total + 10, 30);
  });
  doc.y += 4;
}

function callout(block: Extract<GuideBlock, { type: "callout" }>) {
  const style = CALLOUT[block.tone];
  const title = block.title ?? style.label;
  const pad = 12;
  const inner = CONTENT_WIDTH - pad * 2 - 4;
  doc.font(BOLD).fontSize(10);
  const titleH = doc.heightOfString(title, { width: inner });
  const textH = richHeight(block.text, inner, 9.8, 3);
  const height = pad * 2 + titleH + 4 + textH;
  ensure(height + 8);

  const y = doc.y;
  doc.roundedRect(MARGIN.left, y, CONTENT_WIDTH, height, 8).fill(style.bg);
  doc.roundedRect(MARGIN.left, y, 4, height, 2).fill(style.bar);
  doc.font(BOLD).fontSize(10).fillColor(style.title).text(title, MARGIN.left + pad + 4, y + pad, { width: inner });
  richText(block.text, MARGIN.left + pad + 4, y + pad + titleH + 4, inner, 9.8, COLOR.body, 3);
  doc.y = y + height + 12;
}

function table(block: Extract<GuideBlock, { type: "table" }>) {
  const cellPad = 7;
  const total = block.widths?.reduce((sum, w) => sum + w, 0) ?? 100;
  const columns = block.head.map((_, i) => ((block.widths?.[i] ?? 100 / block.head.length) / total) * CONTENT_WIDTH);

  const drawHeader = () => {
    const h = 24;
    ensure(h + 30);
    const y = doc.y;
    doc.rect(MARGIN.left, y, CONTENT_WIDTH, h).fill(COLOR.sky);
    let x = MARGIN.left;
    block.head.forEach((label, i) => {
      doc.font(BOLD).fontSize(9.5).fillColor(COLOR.white).text(label, x + cellPad, y + 7.5, { width: columns[i] - cellPad * 2 });
      x += columns[i];
    });
    doc.y = y + h;
  };

  drawHeader();
  block.rows.forEach((row, rowIndex) => {
    const heights = row.map((cell, i) => richHeight(cell, columns[i] - cellPad * 2, 9.5, 2.5));
    const rowH = Math.max(...heights) + cellPad * 2;
    if (doc.y + rowH > BOTTOM) {
      doc.addPage();
      drawHeader();
    }
    const y = doc.y;
    doc.rect(MARGIN.left, y, CONTENT_WIDTH, rowH).fill(rowIndex % 2 === 0 ? COLOR.white : COLOR.zebra);
    let x = MARGIN.left;
    row.forEach((cell, i) => {
      richText(cell, x + cellPad, y + cellPad, columns[i] - cellPad * 2, 9.5, COLOR.body, 2.5);
      x += columns[i];
    });
    doc.moveTo(MARGIN.left, y + rowH).lineTo(PAGE.width - MARGIN.right, y + rowH).lineWidth(0.6).strokeColor(COLOR.line).stroke();
    doc.y = y + rowH;
  });
  doc.y += 14;
}

function legend(block: Extract<GuideBlock, { type: "legend" }>) {
  doc.font(BOLD).fontSize(9.5);
  const chipCol = Math.min(150, Math.max(...block.items.map((item) => doc.widthOfString(item.chip) + 20)) + 14);
  for (const item of block.items) {
    const textH = richHeight(item.text, CONTENT_WIDTH - chipCol - 10, 10, 2.5);
    const rowH = Math.max(textH, 18) + 6;
    ensure(rowH);
    const y = doc.y;
    const style = CHIP[item.tone];
    doc.font(BOLD).fontSize(9.5);
    const chipW = Math.min(chipCol - 10, doc.widthOfString(item.chip) + 20);
    doc.roundedRect(MARGIN.left, y, chipW, 18, 9).fill(style.bg);
    doc.fillColor(style.fg).text(item.chip, MARGIN.left, y + 4.6, { width: chipW, align: "center", lineBreak: false });
    richText(item.text, MARGIN.left + chipCol, y + 3, CONTENT_WIDTH - chipCol, 10, COLOR.body, 2.5);
    doc.y = y + rowH;
  }
  doc.y += 8;
}

function faq(block: Extract<GuideBlock, { type: "faq" }>) {
  const indent = 16;
  for (const item of block.items) {
    doc.font(BOLD).fontSize(10.5);
    const qH = doc.heightOfString(item.q, { width: CONTENT_WIDTH - indent });
    const aH = richHeight(item.a, CONTENT_WIDTH - indent, 10, 3);
    const total = qH + 4 + aH;
    ensure(total + 14);
    const y = doc.y;
    doc.roundedRect(MARGIN.left, y, 3, total, 1.5).fill(COLOR.skyLight);
    doc.font(BOLD).fontSize(10.5).fillColor(COLOR.sky).text(item.q, MARGIN.left + indent, y, { width: CONTENT_WIDTH - indent });
    richText(item.a, MARGIN.left + indent, y + qH + 4, CONTENT_WIDTH - indent, 10, COLOR.body, 3);
    doc.y = y + total + 12;
  }
}

function renderBlock(block: GuideBlock) {
  switch (block.type) {
    case "p":
      return paragraph(block.text);
    case "heading":
      return subheading(block.text);
    case "steps":
      return steps(block.items);
    case "list":
      return bulletList(block.items);
    case "callout":
      return callout(block);
    case "table":
      return table(block);
    case "legend":
      return legend(block);
    case "faq":
      return faq(block);
  }
}

/* ---------- armado ---------- */

cover();

// Página 2: índice (se completa al final, cuando se sabe en qué página cae cada sección).
doc.addPage();
doc.addPage();

const sectionPages: number[] = [];
const bufferStart = doc.bufferedPageRange().start;
staffGuide.sections.forEach((section, index) => {
  if (index > 0) {
    doc.y += 18;
    if (doc.y > BOTTOM - 160) doc.addPage();
  }
  sectionHeading(section, index + 1);
  sectionPages.push(doc.bufferedPageRange().count - 1 - bufferStart);
  section.blocks.forEach(renderBlock);
});

// Índice
doc.switchToPage(1);
doc.font(BOLD).fontSize(22).fillColor(COLOR.text).text("Contenido", MARGIN.left, MARGIN.top, { width: CONTENT_WIDTH });
doc.moveTo(MARGIN.left, doc.y + 6).lineTo(PAGE.width - MARGIN.right, doc.y + 6).lineWidth(1.2).strokeColor(COLOR.skyLight).stroke();
let tocY = doc.y + 30;
staffGuide.sections.forEach((section, index) => {
  const pageNumber = sectionPages[index] + 1;
  doc.roundedRect(MARGIN.left, tocY - 3, 22, 22, 6).fill(COLOR.skyLight);
  doc.font(BOLD).fontSize(10).fillColor(COLOR.sky).text(String(index + 1), MARGIN.left, tocY + 2.5, { width: 22, align: "center" });
  doc.font(REGULAR).fontSize(11.5).fillColor(COLOR.text).text(section.title, MARGIN.left + 34, tocY + 1.5, {
    lineBreak: false,
  });
  if (section.adminOnly) {
    const titleW = doc.widthOfString(section.title);
    doc.font(BOLD).fontSize(7.5).fillColor("#b45309").text("SOLO ADMINISTRACIÓN", MARGIN.left + 34 + titleW + 8, tocY + 4, {
      lineBreak: false,
    });
  }
  doc.font(BOLD).fontSize(11.5).fillColor(COLOR.sky).text(String(pageNumber), PAGE.width - MARGIN.right - 30, tocY + 1.5, {
    width: 30,
    align: "right",
    lineBreak: false,
  });
  doc.moveTo(MARGIN.left + 34, tocY + 22).lineTo(PAGE.width - MARGIN.right, tocY + 22).lineWidth(0.5).dash(1, { space: 2.5 }).strokeColor(COLOR.line).stroke().undash();
  tocY += 34;
});

// Pie de página en todas las hojas menos la portada.
const range = doc.bufferedPageRange();
for (let i = range.start + 1; i < range.start + range.count; i++) {
  doc.switchToPage(i);
  doc.page.margins.bottom = 0;
  doc.moveTo(MARGIN.left, PAGE.height - 48).lineTo(PAGE.width - MARGIN.right, PAGE.height - 48).lineWidth(0.6).strokeColor(COLOR.line).stroke();
  doc.font(REGULAR).fontSize(8).fillColor(COLOR.muted).text("IEC English Institute · " + staffGuide.title, MARGIN.left, PAGE.height - 38, {
    width: CONTENT_WIDTH - 80,
    lineBreak: false,
  });
  doc.text(`Página ${i + 1} de ${range.count}`, PAGE.width - MARGIN.right - 80, PAGE.height - 38, {
    width: 80,
    align: "right",
    lineBreak: false,
  });
}

doc.end();
console.log(`PDF generado: ${OUTPUT} (${range.count} páginas)`);
