/**
 * Datos de prueba para la prueba de carga: alumnos, docentes, grupos, contenido,
 * asistencia y progreso en un volumen parecido al de un año lectivo real.
 *
 *   npm run loadtest:seed              crea 200 alumnos (o los que indiques con --alumnos N)
 *   npm run loadtest:clean             borra todo lo que creó este script, y nada más
 *
 * Todo lo que se crea lleva un identificador que empieza con "lt_" y un correo terminado
 * en "@iec.test", así que la limpieza no puede tocar datos reales.
 *
 * SOLO funciona contra la base de desarrollo (schema=dev): se niega a correr contra cualquier otra.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { EnrollmentStatus, PrismaClient, Role } from "@prisma/client";
import { currentYear } from "../../src/lib/access";
import { LOADTEST_PASSWORD, TEACHER_COUNT, studentEmail, teacherEmail } from "./accounts";

const prisma = new PrismaClient();

const ID = "lt_";
const GROUPS = 12;
const TEACHERS = TEACHER_COUNT;
const LEVELS_USED = 6;
const COURSES_PER_LEVEL = 3;
const CLASSES_PER_COURSE = 10;
const COMMENTS_PER_CLASS = 4;
const ATTENDANCE_DAYS = 24;

function assertDevDatabase() {
  const url = process.env.DATABASE_URL ?? "";
  if (!/[?&]schema=dev(&|$)/.test(url)) {
    console.error(
      "Este script solo corre contra la base de desarrollo (DATABASE_URL con ?schema=dev).\n" +
        "No se hizo nada."
    );
    process.exit(1);
  }
}

function argNumber(name: string, fallback: number) {
  const i = process.argv.indexOf(name);
  const value = i >= 0 ? Number(process.argv[i + 1]) : NaN;
  return Number.isInteger(value) && value > 0 ? value : fallback;
}

async function chunked<T>(rows: T[], size: number, insert: (chunk: T[]) => Promise<unknown>) {
  for (let i = 0; i < rows.length; i += size) await insert(rows.slice(i, i + size));
}

/** Lunes y jueves hacia atrás desde hoy, para que la asistencia tenga fechas de clase reales. */
function pastClassDates(count: number) {
  const dates: Date[] = [];
  const day = new Date();
  day.setUTCHours(0, 0, 0, 0);
  while (dates.length < count) {
    day.setUTCDate(day.getUTCDate() - 1);
    const weekday = day.getUTCDay();
    if (weekday === 1 || weekday === 4) dates.push(new Date(day));
  }
  return dates;
}

async function clean() {
  const students = await prisma.student.deleteMany({ where: { id: { startsWith: ID } } });
  const groups = await prisma.group.deleteMany({ where: { id: { startsWith: ID } } });
  const courses = await prisma.course.deleteMany({ where: { id: { startsWith: ID } } });
  const users = await prisma.user.deleteMany({ where: { id: { startsWith: ID } } });
  console.log(
    `Se borraron ${users.count} usuarios, ${students.count} alumnos, ${groups.count} grupos y ${courses.count} cursos de prueba de carga.`
  );
}

async function seed() {
  const studentCount = argNumber("--alumnos", 200);

  const existing = await prisma.user.count({ where: { id: { startsWith: ID } } });
  if (existing > 0) {
    console.error(`Ya hay ${existing} usuarios de prueba de carga. Corré primero: npm run loadtest:clean`);
    process.exit(1);
  }

  const levels = await prisma.level.findMany({
    where: { kind: "REGULAR" },
    orderBy: { order: "asc" },
    take: LEVELS_USED,
  });
  if (levels.length === 0) {
    console.error("No hay niveles en la base de desarrollo. Corré primero: npx prisma db seed");
    process.exit(1);
  }

  const started = Date.now();
  const year = currentYear();
  const passwordHash = await bcrypt.hash(LOADTEST_PASSWORD, 10);

  // Docentes
  const teachers = Array.from({ length: TEACHERS }, (_, i) => ({
    id: `${ID}teacher_${i + 1}`,
    email: teacherEmail(i + 1),
    name: `Docente Carga ${i + 1}`,
    firstName: "Docente",
    lastName: `Carga ${i + 1}`,
    role: Role.TEACHER,
    passwordHash,
  }));

  // Alumnos (cuenta + ficha)
  const studentUsers = Array.from({ length: studentCount }, (_, i) => ({
    id: `${ID}user_${i + 1}`,
    email: studentEmail(i + 1),
    name: `Alumno${i + 1} LoadTest`,
    firstName: `Alumno${i + 1}`,
    lastName: "LoadTest",
    role: Role.STUDENT,
    passwordHash,
  }));
  const studentRows = studentUsers.map((u, i) => ({
    id: `${ID}student_${i + 1}`,
    firstName: u.firstName,
    lastName: u.lastName,
    userId: u.id,
  }));

  await chunked([...teachers, ...studentUsers], 100, (data) => prisma.user.createMany({ data }));
  await chunked(studentRows, 200, (data) => prisma.student.createMany({ data }));

  // Grupos: los alumnos se reparten parejo entre ellos
  const groups = Array.from({ length: GROUPS }, (_, i) => ({
    id: `${ID}group_${i + 1}`,
    name: `LT Grupo ${String(i + 1).padStart(2, "0")}`,
    levelId: levels[i % levels.length].id,
    teacherId: teachers[i % teachers.length].id,
    weekdays: [1, 4],
    startTime: "18:00",
    room: `Aula ${i + 1}`,
    year,
  }));
  await prisma.group.createMany({ data: groups });

  const enrollments = studentRows.map((s, i) => ({
    id: `${ID}enr_${i + 1}`,
    groupId: groups[i % groups.length].id,
    studentId: s.id,
    status: EnrollmentStatus.ACTIVE,
  }));
  await chunked(enrollments, 200, (data) => prisma.enrollment.createMany({ data }));

  // Contenido: niveles -> cursos -> clases con bloques, un adjunto y comentarios
  const courses: { id: string; levelId: string; title: string; order: number }[] = [];
  const classes: { id: string; courseId: string; title: string; orderIndex: number; description: string; createdById: string }[] = [];
  const blocks: { id: string; classId: string; order: number; body: string }[] = [];
  const attachments: { id: string; classId: string; type: "LINK"; url: string; filename: string; uploadedById: string }[] = [];
  const comments: { id: string; classId: string; authorId: string; body: string }[] = [];

  for (const level of levels) {
    for (let c = 1; c <= COURSES_PER_LEVEL; c++) {
      const courseId = `${ID}course_${level.order}_${c}`;
      courses.push({ id: courseId, levelId: level.id, title: `[LT] Curso ${c}`, order: c });
      for (let k = 1; k <= CLASSES_PER_COURSE; k++) {
        const classId = `${courseId}_class_${k}`;
        const author = teachers[(c + k) % teachers.length].id;
        classes.push({
          id: classId,
          courseId,
          title: `[LT] Clase ${k}: Unit ${c}.${k}`,
          orderIndex: k,
          description: "Contenido de prueba para medir la carga del sitio.",
          createdById: author,
        });
        for (let b = 1; b <= 3; b++) {
          blocks.push({ id: `${classId}_b${b}`, classId, order: b, body: `Bloque ${b}. `.repeat(60) });
        }
        attachments.push({
          id: `${classId}_a1`,
          classId,
          type: "LINK",
          url: "https://example.com/material",
          filename: "Material de apoyo",
          uploadedById: author,
        });
        for (let m = 1; m <= COMMENTS_PER_CLASS; m++) {
          comments.push({
            id: `${classId}_m${m}`,
            classId,
            authorId: teachers[(m + k) % teachers.length].id,
            body: `Comentario ${m} de prueba sobre la clase ${k}.`,
          });
        }
      }
    }
  }
  // Los docentes ya existen, así que los cursos y clases pueden crearse en orden
  await prisma.course.createMany({ data: courses });
  await chunked(classes, 200, (data) => prisma.class.createMany({ data }));
  await chunked(blocks, 300, (data) => prisma.contentBlock.createMany({ data }));
  await chunked(attachments, 300, (data) => prisma.attachment.createMany({ data }));
  await chunked(comments, 300, (data) => prisma.comment.createMany({ data }));

  // Progreso: cada alumno tiene marcada como vista una parte de las clases de su nivel
  const classesByLevel = new Map<string, string[]>();
  for (const course of courses) {
    const list = classesByLevel.get(course.levelId) ?? [];
    list.push(...classes.filter((c) => c.courseId === course.id).map((c) => c.id));
    classesByLevel.set(course.levelId, list);
  }
  const completions: { id: string; userId: string; classId: string }[] = [];
  enrollments.forEach((enrollment, i) => {
    const group = groups.find((g) => g.id === enrollment.groupId)!;
    const levelClasses = classesByLevel.get(group.levelId) ?? [];
    const seen = Math.floor(levelClasses.length * (0.15 + ((i * 37) % 60) / 100));
    levelClasses.slice(0, seen).forEach((classId, n) => {
      completions.push({ id: `${ID}done_${i + 1}_${n}`, userId: studentUsers[i].id, classId });
    });
  });
  await chunked(completions, 500, (data) => prisma.classCompletion.createMany({ data }));

  // Asistencia: las últimas clases de cada grupo, con ~8% de ausencias
  const dates = pastClassDates(ATTENDANCE_DAYS);
  const sessions: { id: string; groupId: string; date: Date; recordedById: string }[] = [];
  const absences: { id: string; sessionId: string; enrollmentId: string; justified: boolean }[] = [];
  groups.forEach((group, g) => {
    const members = enrollments.filter((e) => e.groupId === group.id);
    dates.forEach((date, d) => {
      const sessionId = `${ID}session_${g + 1}_${d + 1}`;
      sessions.push({ id: sessionId, groupId: group.id, date, recordedById: group.teacherId });
      members.forEach((member, m) => {
        if ((m * 7 + d * 13 + g) % 12 === 0) {
          absences.push({ id: `${sessionId}_${m}`, sessionId, enrollmentId: member.id, justified: m % 3 === 0 });
        }
      });
    });
  });
  await chunked(sessions, 300, (data) => prisma.attendanceSession.createMany({ data }));
  await chunked(absences, 500, (data) => prisma.absence.createMany({ data }));

  // Notas: dos por alumno
  const grades = enrollments.flatMap((e, i) => [
    { id: `${ID}grade_${i + 1}_a`, enrollmentId: e.id, key: "parcial1", value: 5 + (i % 6) },
    { id: `${ID}grade_${i + 1}_b`, enrollmentId: e.id, key: "parcial2", value: 4 + (i % 7) },
  ]);
  await chunked(grades, 500, (data) => prisma.grade.createMany({ data }));

  console.log(
    `Listo en ${((Date.now() - started) / 1000).toFixed(1)} s: ${studentCount} alumnos, ${TEACHERS} docentes, ` +
      `${GROUPS} grupos, ${classes.length} clases (${comments.length} comentarios), ` +
      `${completions.length} clases vistas, ${sessions.length} pases de lista (${absences.length} ausencias).`
  );
  console.log(`Cuentas: ${studentEmail(1)} … ${studentEmail(studentCount)} y ${teacherEmail(1)} … ${teacherEmail(TEACHERS)}`);
  console.log("Cuando termines: npm run loadtest:clean");
}

async function main() {
  assertDevDatabase();
  if (process.argv.includes("--limpiar")) await clean();
  else await seed();
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
