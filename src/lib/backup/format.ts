import type { DMMF } from "@prisma/client/runtime/library";

/**
 * Lógica común del respaldo y la restauración. Se arma a partir del esquema de Prisma, así que
 * cualquier tabla nueva que se agregue entra sola en los respaldos, sin tocar estos scripts.
 */

export type ModelInfo = {
  name: string;
  /** Nombre del acceso en el cliente de Prisma: "AuditLog" -> "auditLog" */
  delegate: string;
  primaryKey: string;
  /** Tablas que tienen que existir antes de cargar esta (por sus claves foráneas). */
  dependsOn: string[];
  dateFields: string[];
};

export const BACKUP_FORMAT = 1;

export type BackupFile = {
  format: number;
  createdAt: string;
  /** Migración más reciente aplicada, para saber con qué versión del esquema se hizo. */
  lastMigration: string | null;
  tables: Record<string, Record<string, unknown>[]>;
};

const UNSUPPORTED_TYPES = new Set(["BigInt", "Decimal", "Bytes"]);

export function describeModels(models: readonly DMMF.Model[]): ModelInfo[] {
  return models.map((model) => {
    const unsupported = model.fields.find((f) => UNSUPPORTED_TYPES.has(f.type));
    if (unsupported) {
      throw new Error(
        `El respaldo no sabe guardar el campo ${model.name}.${unsupported.name} (${unsupported.type}). ` +
          "Hay que agregarle soporte en src/lib/backup/format.ts."
      );
    }
    const id = model.fields.filter((f) => f.isId);
    if (id.length !== 1) {
      throw new Error(`La tabla ${model.name} no tiene una clave primaria simple; el respaldo la necesita.`);
    }
    const dependsOn = model.fields
      .filter((f) => f.kind === "object" && (f.relationFromFields?.length ?? 0) > 0 && f.type !== model.name)
      .map((f) => f.type);
    return {
      name: model.name,
      delegate: model.name.charAt(0).toLowerCase() + model.name.slice(1),
      primaryKey: id[0].name,
      dependsOn: [...new Set(dependsOn)],
      dateFields: model.fields.filter((f) => f.kind === "scalar" && f.type === "DateTime").map((f) => f.name),
    };
  });
}

/** Ordena las tablas para que cada una se cargue después de las que referencia. */
export function orderByDependency(models: readonly ModelInfo[]): ModelInfo[] {
  const byName = new Map(models.map((m) => [m.name, m]));
  const ordered: ModelInfo[] = [];
  const state = new Map<string, "visiting" | "done">();

  const visit = (model: ModelInfo, path: string[]) => {
    if (state.get(model.name) === "done") return;
    if (state.get(model.name) === "visiting") {
      throw new Error(`Las tablas se referencian en círculo (${[...path, model.name].join(" → ")}); no se puede ordenar la carga.`);
    }
    state.set(model.name, "visiting");
    for (const dep of model.dependsOn) {
      const target = byName.get(dep);
      if (target) visit(target, [...path, model.name]);
    }
    state.set(model.name, "done");
    ordered.push(model);
  };

  for (const model of models) visit(model, []);
  return ordered;
}

/** Las fechas viajan como texto en el JSON; al restaurar vuelven a ser Date. */
export function reviveRow(model: ModelInfo, row: Record<string, unknown>): Record<string, unknown> {
  const revived = { ...row };
  for (const field of model.dateFields) {
    const value = revived[field];
    if (typeof value === "string") {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) throw new Error(`Fecha inválida en ${model.name}.${field}: ${value}`);
      revived[field] = date;
    }
  }
  return revived;
}

export function timestampForFolder(now: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}_${p(now.getHours())}${p(now.getMinutes())}${p(now.getSeconds())}`;
}

/** Host y schema de la base a la que apunta una URL, sin usuario ni contraseña, para mostrarlos en pantalla. */
export function describeDatabase(url: string) {
  try {
    const parsed = new URL(url);
    return { host: parsed.host, schema: parsed.searchParams.get("schema") ?? "public" };
  } catch {
    return { host: "(URL inválida)", schema: "?" };
  }
}
