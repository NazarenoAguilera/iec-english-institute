/**
 * Restaura un respaldo hecho con `npm run backup` en una base VACÍA.
 *
 *   npm run restore -- --backup backups/iec-2026-09-21_153000                  simulacro: muestra qué haría, no toca nada
 *   npm run restore -- --backup backups/iec-2026-09-21_153000 --confirmar      restaura la base de datos
 *   ... --archivos                                                           además sube los archivos de las clases
 *   ... --env .env.production --confirmar-produccion                         para restaurar en producción
 *
 * Reglas de seguridad:
 *  - Se niega a correr si la base de destino tiene datos: nunca pisa ni mezcla.
 *  - Todo se carga en una sola transacción: o queda completo, o no queda nada.
 *  - Sobre producción hace falta, además, --confirmar-produccion.
 *  - La base destino tiene que tener las migraciones aplicadas (`npx prisma migrate deploy`).
 */
import { config as loadEnv } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { PrismaClient, Prisma } from "@prisma/client";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import {
  BACKUP_FORMAT,
  describeDatabase,
  describeModels,
  orderByDependency,
  reviveRow,
  type BackupFile,
} from "../src/lib/backup/format";

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(name);
const option = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

function fail(message: string): never {
  console.error(`\n✖ ${message}`);
  process.exit(1);
}

const envFile = option("--env");
if (envFile) {
  if (loadEnv({ path: resolve(envFile), override: true, quiet: true }).error) fail(`No se pudo leer el archivo ${envFile}.`);
} else {
  loadEnv({ quiet: true });
}

const CHUNK = 500;

async function restoreFiles(dir: string) {
  const indexPath = join(dir, "archivos", "_indice.json");
  if (!existsSync(indexPath)) fail("Este respaldo no incluye archivos (se hizo con --sin-archivos).");
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) fail("Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY para restaurar los archivos.");

  const { files } = JSON.parse(readFileSync(indexPath, "utf8")) as {
    files: { path: string; file: string; contentType: string | null }[];
  };
  const bucket = process.env.SUPABASE_STORAGE_BUCKET ?? "class-materials";
  const storage = createClient(url, key, { auth: { persistSession: false } }).storage.from(bucket);

  let uploaded = 0;
  let skipped = 0;
  for (const item of files) {
    const { error } = await storage.upload(item.path, readFileSync(join(dir, "archivos", item.file)), {
      upsert: false,
      contentType: item.contentType ?? undefined,
    });
    if (!error) uploaded++;
    else if (/already exists|Duplicate/i.test(error.message)) skipped++;
    else fail(`No se pudo subir ${item.path}: ${error.message}`);
  }
  console.log(`Archivos: ${uploaded} subidos, ${skipped} ya existían (bucket "${bucket}").`);
}

async function main() {
  const backupDir = option("--backup");
  if (!backupDir) fail("Indicá qué respaldo restaurar: --backup backups/iec-AAAA-MM-DD_HHMMSS");
  const dir = resolve(backupDir);
  const dataFile = join(dir, "base-de-datos.json.gz");
  if (!existsSync(dataFile)) fail(`No encuentro ${dataFile}. ¿Es la carpeta de un respaldo?`);

  const backup = JSON.parse(gunzipSync(readFileSync(dataFile)).toString("utf8")) as BackupFile;
  if (backup.format !== BACKUP_FORMAT) fail(`Formato de respaldo ${backup.format} no soportado (este script entiende el ${BACKUP_FORMAT}).`);

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) fail("No hay DATABASE_URL. Revisá el archivo .env (o el que indicaste con --env).");
  const target = describeDatabase(databaseUrl);
  const isProduction = target.schema === "public";

  const models = orderByDependency(describeModels(Prisma.dmmf.datamodel.models));
  const unknown = Object.keys(backup.tables).filter((name) => !models.some((m) => m.name === name));
  if (unknown.length > 0) fail(`El respaldo tiene tablas que esta versión no conoce: ${unknown.join(", ")}. Restauralo con la versión del código con la que se hizo.`);

  console.log(`Respaldo del ${backup.createdAt} (migración ${backup.lastMigration ?? "?"}).`);
  console.log(`Destino: ${target.host} · schema "${target.schema}" → ${isProduction ? "PRODUCCIÓN" : "desarrollo"}`);

  const prisma = new PrismaClient();
  const notEmpty: string[] = [];
  for (const model of models) {
    const delegate = (prisma as unknown as Record<string, { count: () => Promise<number> }>)[model.delegate];
    try {
      if ((await delegate.count()) > 0) notEmpty.push(model.name);
    } catch {
      await prisma.$disconnect();
      fail(`La base de destino no tiene la tabla ${model.name}. Aplicá primero las migraciones: npx prisma migrate deploy`);
    }
  }
  if (notEmpty.length > 0) {
    await prisma.$disconnect();
    fail(`La base de destino no está vacía (${notEmpty.join(", ")}). Restaurar solo se hace sobre una base nueva, con las migraciones aplicadas.`);
  }

  const summary = models.map((m) => ({ tabla: m.name, filas: backup.tables[m.name]?.length ?? 0 })).filter((r) => r.filas > 0);
  console.table(summary);

  if (!flag("--confirmar")) {
    await prisma.$disconnect();
    console.log("\nSimulacro: no se cambió nada. Para restaurar de verdad, repetí el comando agregando --confirmar.");
    return;
  }
  if (isProduction && !flag("--confirmar-produccion")) {
    await prisma.$disconnect();
    fail("El destino es PRODUCCIÓN. Si es lo que querés, agregá también --confirmar-produccion.");
  }

  const started = Date.now();
  await prisma.$transaction(
    async (tx) => {
      for (const model of models) {
        const rows = (backup.tables[model.name] ?? []).map((row) => reviveRow(model, row));
        const delegate = (tx as unknown as Record<string, { createMany: (a: unknown) => Promise<unknown> }>)[model.delegate];
        for (let i = 0; i < rows.length; i += CHUNK) await delegate.createMany({ data: rows.slice(i, i + CHUNK) });
      }
    },
    { timeout: 10 * 60_000, maxWait: 30_000 }
  );
  await prisma.$disconnect();
  console.log(`✔ Base de datos restaurada en ${((Date.now() - started) / 1000).toFixed(1)} s.`);

  if (flag("--archivos")) await restoreFiles(dir);
  else if (existsSync(join(dir, "archivos"))) console.log('Los archivos de las clases no se restauraron (agregá --archivos para subirlos).');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
