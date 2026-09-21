import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { buildAttendanceModel } from "@/lib/export/attendance";
import { buildGradesModel } from "@/lib/export/grades";
import { attendanceWorkbook, exportFileName, gradesWorkbook, uniqueSheetName } from "@/lib/export/workbook";

async function load(bytes: Uint8Array) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(bytes as unknown as ArrayBuffer);
  return workbook;
}

describe("uniqueSheetName", () => {
  it("strips forbidden characters, limits to 31 chars and avoids repeats", () => {
    const used = new Set<string>();
    expect(uniqueSheetName("Inter: A/B [lun]", used)).toBe("Inter A B lun");
    expect(uniqueSheetName("inter a b lun", used)).toBe("inter a b lun (2)");
    expect(uniqueSheetName("x".repeat(50), used)).toHaveLength(31);
  });
});

describe("exportFileName", () => {
  it("makes a plain ascii file name", () => {
    expect(exportFileName("asistencia", "Avanzado B (lun y mié)", 2026)).toBe(
      "asistencia-avanzado-b-lun-y-mie-2026.xlsx",
    );
    expect(exportFileName("notas", "***", 2027)).toBe("notas-grupo-2027.xlsx");
  });
});

describe("attendanceWorkbook", () => {
  it("writes one sheet per group with names, marks and totals", async () => {
    const model = buildAttendanceModel({
      group: { name: "Intermediate A", year: 2026, weekdays: [1] },
      enrollments: [{ id: "e1", status: "ACTIVE", student: { firstName: "Ana", lastName: "Acosta" } }],
      sessions: [
        { date: new Date("2026-03-02T00:00:00.000Z"), held: true, absences: [{ enrollmentId: "e1", justified: false }] },
      ],
      closed: new Set(),
      bounds: { start: new Date("2026-03-01T00:00:00.000Z"), end: new Date("2026-12-15T00:00:00.000Z") },
      today: new Date("2026-03-09T00:00:00.000Z"),
    });

    const workbook = await load(await attendanceWorkbook([model, { ...model, rows: [] }]));
    expect(workbook.worksheets.map((w) => w.name)).toEqual(["Intermediate A", "Intermediate A (2)"]);

    const sheet = workbook.worksheets[0];
    expect(sheet.getCell("A1").value).toBe("Asistencia 2026 · Intermediate A");
    expect(sheet.getCell("B4").value).toBe("Marzo");
    expect(sheet.getCell("B5").value).toBe("Lu 2");
    expect(sheet.getCell("A6").value).toBe("Acosta, Ana");
    expect(sheet.getCell("B6").value).toBe("A");
    expect(sheet.getCell("C6").value).toBeNull();
    expect(sheet.getCell("D6").value).toBe(1); // injustificadas
    expect(sheet.getCell("F6").value).toBe(1); // total
  });
});

describe("gradesWorkbook", () => {
  it("writes grades as numbers, so Excel can compute with them", async () => {
    const model = buildGradesModel({
      group: { name: "Basic 1", year: 2026 },
      enrollments: [
        {
          id: "e1",
          status: "DROPPED",
          student: { firstName: "Ana", lastName: "Acosta" },
          grades: [
            { key: "M1:E", value: 85, retaken: true },
            { key: "M1:O", value: 60, retaken: false },
          ],
        },
      ],
      absences: [{ enrollmentId: "e1", date: new Date("2026-04-06T00:00:00.000Z") }],
    });

    const sheet = (await load(await gradesWorkbook([model]))).worksheets[0];
    expect(sheet.getCell("A6").value).toBe("Acosta, Ana (baja)");
    expect(sheet.getCell("B4").value).toBe("Módulo 1 · Abril");
    expect(sheet.getCell("B5").value).toBe("Escrita");
    expect(sheet.getCell("B6").value).toBe(8.5);
    expect(sheet.getCell("C6").value).toBe(6);
    expect(sheet.getCell("F6").value).toBe(1); // inasistencias del módulo 1
    expect(sheet.getCell("B6").fill).toMatchObject({ fgColor: { argb: "FFFEF3C7" } });
  });
});
