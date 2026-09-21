import ExcelJS from "exceljs";
import { capitalizeFirst, formatMonthEs, weekdayOf } from "@/lib/dates";
import { isPassing } from "@/lib/grading";
import type { AttendanceExportModel } from "@/lib/export/attendance";
import type { GradesExportModel } from "@/lib/export/grades";

export const XLSX_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const HEADER_FILL = "FF0369A1";
const SUBHEADER_FILL = "FFE0F2FE";
const ABSENT_FILL = "FFFECACA";
const JUSTIFIED_FILL = "FFFDE68A";
const CLOSED_FILL = "FFE2E8F0";
const RETAKEN_FILL = "FFFEF3C7";
const FAILING_FONT = "FFB91C1C";

const WEEKDAY_ABBR = ["", "Lu", "Ma", "Mi", "Ju", "Vi", "Sá"];

const solid = (argb: string): ExcelJS.Fill => ({ type: "pattern", pattern: "solid", fgColor: { argb } });
const thinBorder: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FFCBD5E1" } },
  left: { style: "thin", color: { argb: "FFCBD5E1" } },
  bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
  right: { style: "thin", color: { argb: "FFCBD5E1" } },
};

/** Los nombres de hoja de Excel: hasta 31 caracteres, sin `[]:*?/\`, y no repetidos. */
export function uniqueSheetName(raw: string, used: Set<string>): string {
  const base = raw.replace(/[[\]:*?/\\]/g, " ").replace(/\s+/g, " ").trim().slice(0, 31) || "Hoja";
  let name = base;
  for (let n = 2; used.has(name.toLowerCase()); n++) {
    const suffix = ` (${n})`;
    name = `${base.slice(0, 31 - suffix.length)}${suffix}`;
  }
  used.add(name.toLowerCase());
  return name;
}

function newWorkbook() {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "IEC English Institute";
  workbook.created = new Date();
  return workbook;
}

function styleHeaderCell(cell: ExcelJS.Cell, fill: string, fontColor: string) {
  cell.fill = solid(fill);
  cell.font = { bold: true, color: { argb: fontColor }, size: 10 };
  cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
  cell.border = thinBorder;
}

function writeTitle(sheet: ExcelJS.Worksheet, title: string, legend: string) {
  sheet.getCell("A1").value = title;
  sheet.getCell("A1").font = { bold: true, size: 14, color: { argb: "FF0F172A" } };
  sheet.getCell("A2").value = legend;
  sheet.getCell("A2").font = { italic: true, size: 9, color: { argb: "FF64748B" } };
}

function addAttendanceSheet(workbook: ExcelJS.Workbook, model: AttendanceExportModel, used: Set<string>) {
  const sheet = workbook.addWorksheet(uniqueSheetName(model.groupName, used));
  const first = 2;
  const totalsStart = first + model.columns.length;

  writeTitle(
    sheet,
    `Asistencia ${model.year} · ${model.groupName}`,
    "A = falta injustificada · J = falta justificada · vacío = presente · - = no hubo clase. Las faltas justificadas cuentan igual que las injustificadas para los avisos.",
  );

  const monthRow = 4;
  const dayRow = 5;
  sheet.getCell(monthRow, 1).value = "Alumno";
  sheet.mergeCells(monthRow, 1, dayRow, 1);
  styleHeaderCell(sheet.getCell(monthRow, 1), HEADER_FILL, "FFFFFFFF");

  let index = 0;
  while (index < model.columns.length) {
    const monthIndex = model.columns[index].monthIndex;
    let end = index;
    while (end + 1 < model.columns.length && model.columns[end + 1].monthIndex === monthIndex) end++;
    const from = first + index;
    const to = first + end;
    const cell = sheet.getCell(monthRow, from);
    cell.value = capitalizeFirst(formatMonthEs(model.year, monthIndex).split(" de ")[0]);
    if (to > from) sheet.mergeCells(monthRow, from, monthRow, to);
    styleHeaderCell(cell, HEADER_FILL, "FFFFFFFF");
    index = end + 1;
  }

  model.columns.forEach((column, i) => {
    const date = new Date(`${column.date}T00:00:00.000Z`);
    const cell = sheet.getCell(dayRow, first + i);
    cell.value = `${WEEKDAY_ABBR[weekdayOf(date)]} ${date.getUTCDate()}`;
    styleHeaderCell(cell, column.held ? SUBHEADER_FILL : CLOSED_FILL, "FF0F172A");
    sheet.getColumn(first + i).width = 6.5;
  });

  ["Faltas injustificadas", "Faltas justificadas", "Total de faltas"].forEach((label, i) => {
    const cell = sheet.getCell(monthRow, totalsStart + i);
    cell.value = label;
    sheet.mergeCells(monthRow, totalsStart + i, dayRow, totalsStart + i);
    styleHeaderCell(cell, HEADER_FILL, "FFFFFFFF");
    sheet.getColumn(totalsStart + i).width = 14;
  });

  model.rows.forEach((row, r) => {
    const rowNumber = dayRow + 1 + r;
    const nameCell = sheet.getCell(rowNumber, 1);
    nameCell.value = row.dropped ? `${row.name} (baja)` : row.name;
    nameCell.border = thinBorder;
    if (row.dropped) nameCell.font = { italic: true, color: { argb: "FF94A3B8" } };

    row.marks.forEach((mark, i) => {
      const cell = sheet.getCell(rowNumber, first + i);
      cell.value = mark === "" ? null : mark;
      cell.alignment = { horizontal: "center" };
      cell.border = thinBorder;
      if (mark === "A") cell.fill = solid(ABSENT_FILL);
      if (mark === "J") cell.fill = solid(JUSTIFIED_FILL);
      if (mark === "-") cell.fill = solid(CLOSED_FILL);
    });

    [row.unjustified, row.justified, row.unjustified + row.justified].forEach((value, i) => {
      const cell = sheet.getCell(rowNumber, totalsStart + i);
      cell.value = value;
      cell.alignment = { horizontal: "center" };
      cell.border = thinBorder;
      if (i === 2) cell.font = { bold: true };
    });
  });

  sheet.getColumn(1).width = 34;
  sheet.views = [{ state: "frozen", xSplit: 1, ySplit: dayRow }];
  sheet.pageSetup = { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
}

function addGradesSheet(workbook: ExcelJS.Workbook, model: GradesExportModel, used: Set<string>) {
  const sheet = workbook.addWorksheet(uniqueSheetName(model.groupName, used));
  const first = 2;

  writeTitle(
    sheet,
    `Notas ${model.year} · ${model.groupName}`,
    "Fondo amarillo = recuperatorio (reemplaza la nota anterior) · rojo = menor a 7 · vacío = sin nota. Las inasistencias son las del mes, justificadas o no.",
  );

  const groupRow = 4;
  const labelRow = 5;
  sheet.getCell(groupRow, 1).value = "Alumno";
  sheet.mergeCells(groupRow, 1, labelRow, 1);
  styleHeaderCell(sheet.getCell(groupRow, 1), HEADER_FILL, "FFFFFFFF");

  let index = 0;
  while (index < model.columns.length) {
    const group = model.columns[index].group;
    let end = index;
    while (end + 1 < model.columns.length && model.columns[end + 1].group === group) end++;
    const from = first + index;
    const to = first + end;
    const cell = sheet.getCell(groupRow, from);
    cell.value = group;
    if (to > from) sheet.mergeCells(groupRow, from, groupRow, to);
    styleHeaderCell(cell, HEADER_FILL, "FFFFFFFF");
    index = end + 1;
  }

  model.columns.forEach((column, i) => {
    const cell = sheet.getCell(labelRow, first + i);
    cell.value = column.label;
    styleHeaderCell(cell, SUBHEADER_FILL, "FF0F172A");
    sheet.getColumn(first + i).width = column.kind === "absences" ? 14 : 12;
  });

  model.rows.forEach((row, r) => {
    const rowNumber = labelRow + 1 + r;
    const nameCell = sheet.getCell(rowNumber, 1);
    nameCell.value = row.dropped ? `${row.name} (baja)` : row.name;
    nameCell.border = thinBorder;
    if (row.dropped) nameCell.font = { italic: true, color: { argb: "FF94A3B8" } };

    model.columns.forEach((column, i) => {
      const cell = sheet.getCell(rowNumber, first + i);
      cell.alignment = { horizontal: "center" };
      cell.border = thinBorder;

      if (column.kind === "absences") {
        const periodId = column.id.split(":")[0];
        const count = row.absences[periodId];
        if (count) cell.value = count;
        return;
      }

      const grade = row.cells[column.id];
      if (!grade) return;
      cell.value = grade.tenths / 10;
      if (grade.retaken) cell.fill = solid(RETAKEN_FILL);
      if (!isPassing(grade.tenths)) cell.font = { color: { argb: FAILING_FONT }, bold: true };
    });
  });

  sheet.getColumn(1).width = 34;
  sheet.views = [{ state: "frozen", xSplit: 1, ySplit: labelRow }];
  sheet.pageSetup = { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
}

async function toBuffer(workbook: ExcelJS.Workbook): Promise<Uint8Array> {
  return new Uint8Array(await workbook.xlsx.writeBuffer());
}

export async function attendanceWorkbook(models: AttendanceExportModel[]): Promise<Uint8Array> {
  const workbook = newWorkbook();
  const used = new Set<string>();
  for (const model of models) addAttendanceSheet(workbook, model, used);
  return toBuffer(workbook);
}

export async function gradesWorkbook(models: GradesExportModel[]): Promise<Uint8Array> {
  const workbook = newWorkbook();
  const used = new Set<string>();
  for (const model of models) addGradesSheet(workbook, model, used);
  return toBuffer(workbook);
}

/** "Intermediate A (lun y mié)" + 2026 -> "asistencia-intermediate-a-lun-y-mie-2026.xlsx" */
export function exportFileName(kind: "asistencia" | "notas", label: string, year: number): string {
  const slug = label
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${kind}-${slug || "grupo"}-${year}.xlsx`;
}
