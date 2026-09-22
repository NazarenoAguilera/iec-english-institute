import { describe, expect, it } from "vitest";
import { Prisma } from "@prisma/client";
import { describeDatabase, describeModels, orderByDependency, reviveRow, timestampForFolder, type ModelInfo } from "./format";

const model = (name: string, dependsOn: string[] = [], dateFields: string[] = []): ModelInfo => ({
  name,
  delegate: name.toLowerCase(),
  primaryKey: "id",
  dependsOn,
  dateFields,
});

describe("orderByDependency", () => {
  it("carga cada tabla después de las que referencia", () => {
    const ordered = orderByDependency([model("Enrollment", ["Group", "Student"]), model("Group", ["User"]), model("Student"), model("User")]).map((m) => m.name);
    expect(ordered.indexOf("User")).toBeLessThan(ordered.indexOf("Group"));
    expect(ordered.indexOf("Group")).toBeLessThan(ordered.indexOf("Enrollment"));
    expect(ordered.indexOf("Student")).toBeLessThan(ordered.indexOf("Enrollment"));
    expect(ordered).toHaveLength(4);
  });

  it("avisa si las tablas se referencian en círculo", () => {
    expect(() => orderByDependency([model("A", ["B"]), model("B", ["A"])])).toThrow(/en círculo/);
  });

  it("ordena todas las tablas reales del esquema, sin repetir ni perder ninguna", () => {
    const infos = describeModels(Prisma.dmmf.datamodel.models);
    const ordered = orderByDependency(infos);
    expect(ordered.map((m) => m.name).sort()).toEqual(infos.map((m) => m.name).sort());

    const position = new Map(ordered.map((m, i) => [m.name, i]));
    for (const m of infos) {
      for (const dep of m.dependsOn) expect(position.get(dep)!).toBeLessThan(position.get(m.name)!);
    }
  });
});

describe("describeModels", () => {
  const infos = describeModels(Prisma.dmmf.datamodel.models);

  it("reconoce la clave primaria y el nombre del acceso de cada tabla", () => {
    expect(infos.find((m) => m.name === "User")).toMatchObject({ primaryKey: "id", delegate: "user" });
    expect(infos.find((m) => m.name === "AuditLog")?.delegate).toBe("auditLog");
    expect(infos.find((m) => m.name === "SiteSetting")?.primaryKey).toBe("key");
  });

  it("detecta las dependencias por clave foránea, sin contar las inversas", () => {
    expect(infos.find((m) => m.name === "Enrollment")?.dependsOn.sort()).toEqual(["Group", "Student"]);
    expect(infos.find((m) => m.name === "User")?.dependsOn).toEqual([]);
  });

  it("encuentra los campos de fecha", () => {
    expect(infos.find((m) => m.name === "AcademicYear")?.dateFields.sort()).toEqual(["endDate", "startDate"]);
  });
});

describe("reviveRow", () => {
  it("convierte las fechas de texto a Date y deja el resto igual", () => {
    const row = reviveRow(model("Thing", [], ["createdAt", "endDate"]), {
      id: "a",
      createdAt: "2026-09-21T10:30:00.000Z",
      endDate: null,
      name: "x",
    });
    expect(row.createdAt).toEqual(new Date("2026-09-21T10:30:00.000Z"));
    expect(row.endDate).toBeNull();
    expect(row.name).toBe("x");
  });

  it("rechaza una fecha inválida en vez de cargarla mal", () => {
    expect(() => reviveRow(model("Thing", [], ["createdAt"]), { createdAt: "no es una fecha" })).toThrow(/Fecha inválida/);
  });
});

describe("timestampForFolder", () => {
  it("arma un nombre ordenable por fecha", () => {
    expect(timestampForFolder(new Date(2026, 8, 5, 7, 4, 9))).toBe("2026-09-05_070409");
  });
});

describe("describeDatabase", () => {
  it("muestra el servidor y el schema pero nunca las credenciales", () => {
    const shown = JSON.stringify(describeDatabase("postgresql://user:secreto@host.example.com:6543/postgres?schema=dev"));
    expect(shown).toContain("host.example.com:6543");
    expect(shown).toContain("dev");
    expect(shown).not.toContain("secreto");
  });

  it("sin parámetro schema, es el público (producción)", () => {
    expect(describeDatabase("postgresql://u:p@h:5432/postgres").schema).toBe("public");
  });
});
