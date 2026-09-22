/**
 * Prueba de carga: simula alumnos y docentes navegando el sitio a la vez.
 *
 *   npm run loadtest:seed                       (una vez: crea los usuarios de prueba)
 *   npx next build && AUTH_TRUST_HOST=true npx next start -p 3100
 *   npm run loadtest:run -- --escenario pico
 *
 * Escenarios (--escenario):
 *   base     1 alumno solo: cuánto tarda cada pantalla sin carga, para comparar
 *   pico     200 alumnos + 10 docentes conectados a la vez durante 3 minutos, abriendo una pantalla
 *            cada 15-45 s (leer una clase lleva tiempo): una hora pico normal
 *   entrada  200 alumnos que inician sesión todos en 10 s y abren pantallas cada 5-15 s
 *            (empieza la clase y todos abren el sitio a la vez)
 *   estres   los mismos usuarios abriendo una pantalla cada 3-9 s (unas 5 veces más rápido que lo real),
 *            para encontrar el límite
 *
 * Opciones: --alumnos N  --docentes N  --duracion SEG  --entrada SEG  --pausa MIN-MAX (seg)
 *           --precarga N (precargas por pantalla, 5 por defecto: el navegador precarga los enlaces del menú; 0 = sin ellas)
 *
 * Solo corre contra localhost y contra la base de desarrollo: no se puede apuntar a producción.
 */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { LOADTEST_PASSWORD, TEACHER_COUNT, studentEmail, teacherEmail } from "./accounts";

const BASE = argString("--url", "http://localhost:3100").replace(/\/$/, "");
const SCENARIOS = {
  base: { students: 1, teachers: 0, duration: 40, rampUp: 1, pause: [2, 3] as [number, number] },
  pico: { students: 200, teachers: 10, duration: 180, rampUp: 30, pause: [15, 45] as [number, number] },
  entrada: { students: 200, teachers: 0, duration: 60, rampUp: 10, pause: [5, 15] as [number, number] },
  estres: { students: 200, teachers: 8, duration: 120, rampUp: 30, pause: [3, 9] as [number, number] },
};

function argString(name: string, fallback: string) {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}
function argNumber(name: string, fallback: number) {
  const value = Number(argString(name, ""));
  return Number.isFinite(value) && value >= 0 && argString(name, "") !== "" ? value : fallback;
}

function assertSafeTarget() {
  const host = new URL(BASE).hostname;
  if (host !== "localhost" && host !== "127.0.0.1") {
    console.error(`Solo se prueba contra localhost (pediste ${host}). No se hizo nada.`);
    process.exit(1);
  }
  if (!/[?&]schema=dev(&|$)/.test(process.env.DATABASE_URL ?? "")) {
    console.error("DATABASE_URL no apunta a la base de desarrollo (?schema=dev). No se hizo nada.");
    process.exit(1);
  }
}

// ---------- medición ----------

type Sample = { route: string; ms: number; ttfb: number; ok: boolean; status: number; note?: string; at: number };
const samples: Sample[] = [];
const loginSamples: Sample[] = [];
let runStart = Date.now();
let rscToken: string | undefined;
let inFlight = 0;
let peakInFlight = 0;

function percentile(sorted: number[], p: number) {
  if (sorted.length === 0) return 0;
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)];
}

// ---------- HTTP con cookies ----------

class Session {
  private cookies = new Map<string, string>();

  private store(res: Response) {
    for (const line of res.headers.getSetCookie()) {
      const [pair] = line.split(";");
      const eq = pair.indexOf("=");
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      if (value === "" || /expires=Thu, 01 Jan 1970/i.test(line)) this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
  }

  private header() {
    return [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ");
  }

  /** Pide una URL y mide cuánto tarda en llegar la primera respuesta y la página completa. */
  async request(path: string, init: RequestInit & { prefetch?: boolean } = {}) {
    const headers: Record<string, string> = { cookie: this.header(), ...(init.headers as Record<string, string>) };
    if (init.prefetch) {
      // Como el navegador: pide la versión RSC de la ruta con el parámetro _rsc. Next lo calcula
      // a partir de los encabezados; sin el valor correcto redirige, así que se averigua una vez.
      headers.rsc = "1";
      headers["next-router-prefetch"] = "1";
      rscToken ??= await this.discoverRscToken(path, headers);
      path += `${path.includes("?") ? "&" : "?"}_rsc=${rscToken}`;
    }
    inFlight++;
    peakInFlight = Math.max(peakInFlight, inFlight);
    const started = performance.now();
    try {
      const res = await fetch(`${BASE}${path}`, { ...init, headers, redirect: "manual" });
      const ttfb = performance.now() - started;
      this.store(res);
      const body = await res.text();
      return { res, body, ms: performance.now() - started, ttfb };
    } finally {
      inFlight--;
    }
  }

  private async discoverRscToken(path: string, headers: Record<string, string>) {
    const probe = await fetch(`${BASE}${path}?_rsc=x`, { headers, redirect: "manual" });
    await probe.text();
    return new URL(probe.headers.get("location") ?? "", BASE).searchParams.get("_rsc") ?? "x";
  }

  async login(email: string) {
    const started = performance.now();
    let note: string | undefined;
    let ok = false;
    let status = 0;
    try {
      const csrf = await this.request("/api/auth/csrf");
      const { csrfToken } = JSON.parse(csrf.body) as { csrfToken: string };
      const form = new URLSearchParams({ csrfToken, email, password: LOADTEST_PASSWORD, json: "true" });
      const done = await this.request("/api/auth/callback/credentials", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: form,
      });
      status = done.res.status;
      ok = [...this.cookies.keys()].some((name) => name.includes("session-token"));
      if (!ok) note = `${email}: sin cookie de sesión (HTTP ${status}${done.res.headers.get("location") ? ` → ${done.res.headers.get("location")}` : ""})`;
    } catch (err) {
      note = (err as Error).message;
    }
    const ms = performance.now() - started;
    loginSamples.push({ route: "login", ms, ttfb: ms, ok, status, note, at: Date.now() - runStart });
    return ok;
  }

  async view(route: string, path: string, opts: { prefetch?: boolean } = {}) {
    let status = 0;
    let ok = false;
    let note: string | undefined;
    let ms = 0;
    let ttfb = 0;
    try {
      const r = await this.request(path, { prefetch: opts.prefetch });
      ({ ms, ttfb } = r);
      status = r.res.status;
      ok = status === 200 && !r.body.includes("Algo salio mal") && !r.body.includes("Algo salió mal");
      if (status !== 200) note = `HTTP ${status}${r.res.headers.get("location") ? ` → ${r.res.headers.get("location")}` : ""}`;
      else if (!ok) note = "la página mostró el aviso de error";
    } catch (err) {
      ms = 0;
      note = (err as Error).message;
    }
    samples.push({ route, ms, ttfb, ok, status, note, at: Date.now() - runStart });
  }
}

// ---------- recorridos ----------

type LevelInfo = { levelId: string; courses: { courseId: string; classIds: string[] }[] };

const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const between = ([min, max]: [number, number]) => (min + Math.random() * (max - min)) * 1000;

function weighted<T>(options: [number, T][]): T {
  const total = options.reduce((sum, [w]) => sum + w, 0);
  let roll = Math.random() * total;
  for (const [w, value] of options) if ((roll -= w) < 0) return value;
  return options[0][1];
}

async function studentVisit(s: Session, own: LevelInfo, prefetches: number) {
  const course = pick(own.courses);
  const visit = weighted<() => Promise<void>>([
    [25, () => s.view("alumno: inicio", "/lobby")],
    [40, () => s.view("alumno: clase", `/lobby/${own.levelId}/${course.courseId}/${pick(course.classIds)}`)],
    [10, () => s.view("alumno: nivel", `/lobby/${own.levelId}`)],
    [8, () => s.view("alumno: curso", `/lobby/${own.levelId}/${course.courseId}`)],
    [7, () => s.view("alumno: calendario", "/lobby/calendario")],
    [5, () => s.view("alumno: contenido", "/lobby/contenido")],
    [5, () => s.view("alumno: buscar", "/lobby/buscar?q=unit")],
  ]);
  await visit();
  const links = ["/lobby/contenido", "/lobby/calendario", "/lobby/ayuda", "/lobby/perfil", "/lobby"];
  await Promise.all(
    Array.from({ length: prefetches }, (_, i) => s.view("precarga (RSC)", links[i % links.length], { prefetch: true }))
  );
}

async function teacherVisit(s: Session, groupIds: string[], prefetches: number) {
  const groupId = pick(groupIds);
  const visit = weighted<() => Promise<void>>([
    [20, () => s.view("docente: inicio", "/lobby")],
    [15, () => s.view("docente: grupos", "/lobby/grupos")],
    [15, () => s.view("docente: grupo", `/lobby/grupos/${groupId}`)],
    [20, () => s.view("docente: asistencia", `/lobby/grupos/${groupId}/asistencia`)],
    [10, () => s.view("docente: notas", `/lobby/grupos/${groupId}/notas`)],
    [10, () => s.view("docente: progreso", "/lobby/progreso")],
    [5, () => s.view("docente: alumnos", "/lobby/alumnos")],
    [5, () => s.view("docente: calendario", "/lobby/calendario")],
  ]);
  await visit();
  const links = ["/lobby/grupos", "/lobby/alumnos", "/lobby/calendario", "/lobby/progreso", "/lobby/ayuda"];
  await Promise.all(
    Array.from({ length: prefetches }, (_, i) => s.view("precarga (RSC)", links[i % links.length], { prefetch: true }))
  );
}

async function virtualUser(
  role: "student" | "teacher",
  n: number,
  startAt: number,
  endAt: number,
  pause: [number, number],
  prefetches: number,
  data: { levelFor: (i: number) => LevelInfo; teacherGroups: (i: number) => string[] }
) {
  await sleep(Math.max(0, startAt - Date.now()));
  const s = new Session();
  if (!(await s.login(role === "student" ? studentEmail(n) : teacherEmail(n)))) return;
  while (Date.now() < endAt) {
    if (role === "student") await studentVisit(s, data.levelFor(n), prefetches);
    else await teacherVisit(s, data.teacherGroups(n), prefetches);
    await sleep(between(pause));
  }
}

// ---------- reporte ----------

function report(label: string, list: Sample[]) {
  const byRoute = new Map<string, Sample[]>();
  for (const s of list) byRoute.set(s.route, [...(byRoute.get(s.route) ?? []), s]);
  const rows = [...byRoute].map(([route, items]) => {
    const good = items.filter((i) => i.ok).map((i) => i.ms).sort((a, b) => a - b);
    const first = items.filter((i) => i.ok).map((i) => i.ttfb).sort((a, b) => a - b);
    return {
      route,
      pedidos: items.length,
      errores: items.filter((i) => !i.ok).length,
      "p50 ms": Math.round(percentile(good, 50)),
      "p95 ms": Math.round(percentile(good, 95)),
      "p99 ms": Math.round(percentile(good, 99)),
      "máx ms": Math.round(good[good.length - 1] ?? 0),
      "1er byte p95": Math.round(percentile(first, 95)),
    };
  });
  rows.sort((a, b) => b["p95 ms"] - a["p95 ms"]);
  console.log(`\n${label}`);
  console.table(rows);
}

async function countSeeded(prefix: string) {
  const prisma = new PrismaClient();
  const count = await prisma.student.count({ where: { id: { startsWith: prefix } } });
  await prisma.$disconnect();
  if (count === 0) {
    console.error("No hay datos de prueba. Corré primero: npm run loadtest:seed");
    process.exit(1);
  }
  return count;
}

async function main() {
  assertSafeTarget();
  const name = argString("--escenario", "pico") as keyof typeof SCENARIOS;
  const preset = SCENARIOS[name];
  if (!preset) {
    console.error(`Escenario desconocido. Opciones: ${Object.keys(SCENARIOS).join(", ")}`);
    process.exit(1);
  }
  const seededStudents = await countSeeded("lt_student_");
  const students = Math.min(argNumber("--alumnos", preset.students), seededStudents);
  const teachers = Math.min(argNumber("--docentes", preset.teachers), TEACHER_COUNT);
  const duration = argNumber("--duracion", preset.duration);
  const rampUp = argNumber("--entrada", preset.rampUp);
  const pauseArg = argString("--pausa", "");
  const pause: [number, number] = /^\d+(\.\d+)?-\d+(\.\d+)?$/.test(pauseArg)
    ? (pauseArg.split("-").map(Number) as [number, number])
    : preset.pause;
  const prefetches = argNumber("--precarga", 5);

  // Qué puede abrir cada usuario según su grupo (los alumnos solo ven el nivel de su grupo)
  const prisma = new PrismaClient();
  const groups = await prisma.group.findMany({
    where: { id: { startsWith: "lt_group_" } },
    orderBy: { name: "asc" },
    select: { id: true, levelId: true, teacherId: true },
  });
  const courses = await prisma.course.findMany({
    where: { id: { startsWith: "lt_course_" } },
    select: { id: true, levelId: true, classes: { select: { id: true } } },
  });
  await prisma.$disconnect();
  if (groups.length === 0) {
    console.error("No hay datos de prueba. Corré primero: npm run loadtest:seed");
    process.exit(1);
  }
  const levelInfo = new Map<string, LevelInfo>();
  for (const c of courses) {
    const info = levelInfo.get(c.levelId) ?? { levelId: c.levelId, courses: [] };
    info.courses.push({ courseId: c.id, classIds: c.classes.map((k) => k.id) });
    levelInfo.set(c.levelId, info);
  }
  // Igual que en el seed: el alumno i está en el grupo (i-1) % grupos
  const levelFor = (n: number) => levelInfo.get(groups[(n - 1) % groups.length].levelId)!;
  const teacherGroups = (n: number) => {
    const mine = groups.filter((g) => g.teacherId === `lt_teacher_${((n - 1) % TEACHER_COUNT) + 1}`).map((g) => g.id);
    return mine.length > 0 ? mine : groups.map((g) => g.id);
  };

  if (argNumber("--alumnos", preset.students) > students) {
    console.log(`(Se piden más alumnos de los sembrados: se usan ${students}. Sembrá más con npm run loadtest:seed -- --alumnos N)`);
  }
  console.log(
    `Escenario "${name}": ${students} alumnos + ${teachers} docentes, entran en ${rampUp} s, navegan ${duration} s, ` +
      `pausa ${pause[0]}-${pause[1]} s, ${prefetches} precargas por pantalla → ${BASE}`
  );

  const t0 = Date.now();
  runStart = t0;
  const endAt = t0 + (rampUp + duration) * 1000;
  const users: Promise<void>[] = [];
  for (let n = 1; n <= students; n++) {
    const startAt = t0 + (students === 1 ? 0 : ((n - 1) / (students - 1)) * rampUp * 1000);
    users.push(virtualUser("student", n, startAt, endAt, pause, prefetches, { levelFor, teacherGroups }));
  }
  for (let n = 1; n <= teachers; n++) {
    const startAt = t0 + ((n - 1) / Math.max(1, teachers - 1)) * rampUp * 1000;
    users.push(virtualUser("teacher", n, startAt, endAt, pause, prefetches, { levelFor, teacherGroups }));
  }

  const ticker = setInterval(() => {
    const failed = samples.filter((s) => !s.ok).length + loginSamples.filter((s) => !s.ok).length;
    console.log(`  ${Math.round((Date.now() - t0) / 1000)} s · ${samples.length} pantallas · ${inFlight} en curso · ${failed} errores`);
  }, 15000);
  await Promise.all(users);
  clearInterval(ticker);

  const elapsed = (Date.now() - t0) / 1000;
  report("Inicio de sesión", loginSamples);
  const pages = samples.filter((s) => s.route !== "precarga (RSC)");
  report("Pantallas (tiempo hasta tener la página completa)", pages);
  if (prefetches > 0) report("Precargas del navegador", samples.filter((s) => s.route === "precarga (RSC)"));

  // La entrada de usuarios (inicios de sesión + primeras pantallas de todos a la vez) es un momento
  // distinto del uso normal: se informa aparte para no mezclarlos.
  const steadyFrom = (rampUp + 15) * 1000;
  const wave = pages.filter((s) => s.at < steadyFrom && s.ok).map((s) => s.ms).sort((a, b) => a - b);
  const steady = pages.filter((s) => s.at >= steadyFrom && s.ok).map((s) => s.ms).sort((a, b) => a - b);
  if (wave.length > 0 && steady.length > 0) {
    console.log(`
Ola de entrada (primeros ${rampUp + 15} s): ${wave.length} pantallas · p50 ${Math.round(percentile(wave, 50))} ms · p95 ${Math.round(percentile(wave, 95))} ms · máx ${Math.round(wave[wave.length - 1])} ms`);
    console.log(`Régimen estable (después)        : ${steady.length} pantallas · p50 ${Math.round(percentile(steady, 50))} ms · p95 ${Math.round(percentile(steady, 95))} ms · p99 ${Math.round(percentile(steady, 99))} ms · máx ${Math.round(steady[steady.length - 1])} ms`);
  }

  const all = [...loginSamples, ...samples];
  const errors = all.filter((s) => !s.ok);
  const okMs = pages.filter((s) => s.ok).map((s) => s.ms).sort((a, b) => a - b);
  console.log(
    `\nTotal: ${all.length} pedidos en ${elapsed.toFixed(0)} s (${(all.length / elapsed).toFixed(1)} por segundo), ` +
      `máximo ${peakInFlight} simultáneos, ${errors.length} con error (${((errors.length / all.length) * 100).toFixed(1)}%).`
  );
  console.log(`Pantallas: p50 ${Math.round(percentile(okMs, 50))} ms · p95 ${Math.round(percentile(okMs, 95))} ms · p99 ${Math.round(percentile(okMs, 99))} ms`);
  const notes = new Map<string, number>();
  for (const e of errors) notes.set(`${e.route}: ${e.note ?? "error"}`, (notes.get(`${e.route}: ${e.note ?? "error"}`) ?? 0) + 1);
  if (notes.size > 0) {
    console.log("\nErrores más comunes:");
    for (const [note, count] of [...notes].sort((a, b) => b[1] - a[1]).slice(0, 8)) console.log(`  ${count} × ${note}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
