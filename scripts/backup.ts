/**
 * Respaldo completo de la plataforma: todas las tablas y los archivos que se subieron a las clases.
 * Solo LEE: no modifica nada en la base ni en el almacenamiento.
 *
 *   npm run backup                                  respalda la base de DESARROLLO (la del archivo .env)
 *   npm run backup -- --env .env.production         respalda PRODUCCIÓN (ver docs/respaldos.md)
 *   npm run backup -- --sin-archivos                solo la base de datos, sin los archivos de las clases
 *
 * Crea la carpeta backups/iec-AAAA-MM-DD_HHMMSS/ con:
 *   base-de-datos.json.gz   todas las tablas, tomadas en un mismo instante (consistentes entre sí)
 *   archivos/               los archivos del almacenamiento, con un índice de sus nombres originales
 *   LEEME.txt               qué contiene y cómo restaurarlo
 *
 * IMPORTANTE: el respaldo contiene datos personales y los hashes de las contraseñas. Guardalo en un lugar
 * privado y no lo subas al repositorio (la carpeta backups/ está ignorada por git).
 */
import { config as loadEnv } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { PrismaClient, Prisma } from "@prisma/client";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import {
  BACKUP_FORMAT,
  describeDatabase,
  describeModels,
  orderByDependency,
  timestampForFolder,
  type BackupFile,
} from "../src/lib/backup/format";

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(name);
const option = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

const envFile = option("--env");
if (envFile) {
  const loaded = loadEnv({ path: resolve(envFile), override: true, quiet: true });
  if (loaded.error) fail(`No se pudo leer el archivo ${envFile}.`);
} else {
  loadEnv({ quiet: true });
}

function fail(message: string): never {
  console.error(`\n✖ ${message}`);
  process.exit(1);
}

const PAGE = 2000;
const STORAGE_PAGE = 1000;

type StoredFile = { path: string; file: string; bytes: number; contentType: string | null };

function safeName(path: string) {
  return path.replace(/[^A-Za-z0-9._-]/g, "_");
}

async function backupFiles(dir: string): Promise<StoredFile[]> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET ?? "class-materials";
  if (!url || !key) fail("Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY para respaldar los archivos. Usá --sin-archivos si solo querés la base.");
  const storage = createClient(url, key, { auth: { persistSession: false } }).storage.from(bucket);

  const found: { path: string; contentType: string | null }[] = [];
  const walk = async (prefix: string) => {
    for (let offset = 0; ; offset += STORAGE_PAGE) {
      const { data, error } = await storage.list(prefix, { limit: STORAGE_PAGE, offset });
      if (error) fail(`No se pudo listar el almacenamiento (${bucket}): ${error.message}`);
      for (const item of data) {
        const path = prefix ? `${prefix}/${item.name}` : item.name;
        if (item.id === null) await walk(path);
        else found.push({ path, contentType: (item.metadata as { mimetype?: string } | null)?.mimetype ?? null });
      }
      if (data.length < STORAGE_PAGE) break;
    }
  };
  await walk("");

  const stored: StoredFile[] = [];
  mkdirSync(join(dir, "archivos"), { recursive: true });
  for (const [i, item] of found.entries()) {
    const { data, error } = await storage.download(item.path);
    if (error || !data) fail(`No se pudo descargar ${item.path}: ${error?.message ?? "sin datos"}`);
    const bytes = Buffer.from(await data.arrayBuffer());
    const file = `${String(i + 1).padStart(5, "0")}-${safeName(item.path)}`;
    writeFileSync(join(dir, "archivos", file), bytes);
    stored.push({ path: item.path, file, bytes: bytes.length, contentType: item.contentType });
  }
  writeFileSync(join(dir, "archivos", "_indice.json"), JSON.stringify({ bucket, files: stored }, null, 2));
  return stored;
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) fail("No hay DATABASE_URL. Revisá el archivo .env (o el que indicaste con --env).");

  const target = describeDatabase(databaseUrl);
  const isProduction = target.schema === "public";
  console.log(`Base de datos: ${target.host} · schema "${target.schema}" → ${isProduction ? "PRODUCCIÓN" : "desarrollo"}`);

  const models = orderByDependency(describeModels(Prisma.dmmf.datamodel.models));
  const prisma = new PrismaClient();
  const started = Date.now();

  // Todas las tablas se leen dentro de una misma transacción: el respaldo es una foto de un solo instante,
  // así que no puede quedar, por ejemplo, una inscripción apuntando a un alumno que aún no se copió.
  const backup = await prisma.$transaction(
    async (tx) => {
      const tables: BackupFile["tables"] = {};
      for (const model of models) {
        const delegate = (tx as unknown as Record<string, { findMany: (a: unknown) => Promise<Record<string, unknown>[]> }>)[model.delegate];
        const rows: Record<string, unknown>[] = [];
        let cursor: unknown;
        for (;;) {
          const page = await delegate.findMany({
            take: PAGE,
            orderBy: { [model.primaryKey]: "asc" },
            ...(cursor === undefined ? {} : { skip: 1, cursor: { [model.primaryKey]: cursor } }),
          });
          rows.push(...page);
          if (page.length < PAGE) break;
          cursor = page[page.length - 1][model.primaryKey];
        }
        tables[model.name] = rows;
      }
      let lastMigration: string | null = null;
      try {
        const [row] = await tx.$queryRaw<{ migration_name: string }[]>`SELECT migration_name FROM _prisma_migrations ORDER BY finished_at DESC LIMIT 1`;
        lastMigration = row?.migration_name ?? null;
      } catch {
        // sin tabla de migraciones: se guarda igual
      }
      return { format: BACKUP_FORMAT, createdAt: new Date().toISOString(), lastMigration, tables } satisfies BackupFile;
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead, timeout: 10 * 60_000, maxWait: 30_000 }
  );
  await prisma.$disconnect();

  const dir = resolve("backups", `iec-${timestampForFolder(new Date())}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "base-de-datos.json.gz"), gzipSync(JSON.stringify(backup)));

  const counts = Object.entries(backup.tables).map(([name, rows]) => ({ tabla: name, filas: rows.length }));
  const totalRows = counts.reduce((sum, c) => sum + c.filas, 0);
  console.log(`Base de datos respaldada: ${totalRows} filas en ${counts.length} tablas.`);
  console.table(counts.filter((c) => c.filas > 0));

  let files: StoredFile[] = [];
  if (flag("--sin-archivos")) console.log("Archivos de clases: omitidos (--sin-archivos).");
  else {
    files = await backupFiles(dir);
    const mb = files.reduce((sum, f) => sum + f.bytes, 0) / 1048576;
    console.log(`Archivos respaldados: ${files.length} (${mb.toFixed(1)} MB).`);
  }

  writeFileSync(
    join(dir, "LEEME.txt"),
    [
      "Respaldo de la plataforma del IEC English Institute",
      `Creado: ${backup.createdAt}`,
      `Base: ${target.host} · schema "${target.schema}" (${isProduction ? "producción" : "desarrollo"})`,
      `Última migración aplicada: ${backup.lastMigration ?? "desconocida"}`,
      `Contenido: ${totalRows} filas en ${counts.length} tablas y ${files.length} archivos.`,
      "",
      "ATENCIÓN: incluye datos personales de alumnos y los hashes de las contraseñas.",
      "Guardalo en un lugar privado; no lo subas al repositorio ni lo compartas.",
      "",
      "Para restaurarlo (en una base vacía con las migraciones aplicadas), ver docs/respaldos.md:",
      `  npm run restore -- --backup "${dir}" --confirmar${files.length > 0 ? " --archivos" : ""}`,
      "",
    ].join("\n")
  );

  console.log(`\n✔ Listo en ${((Date.now() - started) / 1000).toFixed(1)} s → ${dir}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
