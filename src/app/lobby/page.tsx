import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AppHeader } from "@/components/AppHeader";
import { InstituteFooter } from "@/components/InstituteFooter";
import { LevelCard } from "@/components/LevelCard";
import { CreateLevelForm } from "@/components/CreateLevelForm";
import { getLevelIcon } from "@/lib/levelIcons";

const LEVEL_ACCENTS = [
  "from-sky-400 to-sky-600",
  "from-blue-400 to-blue-600",
  "from-cyan-400 to-cyan-600",
  "from-indigo-400 to-indigo-600",
];

function StatChip({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-white/10 p-3 text-center backdrop-blur">
      <p className="text-xl font-semibold">{value}</p>
      <p className="text-xs text-sky-100">{label}</p>
    </div>
  );
}

export default async function LobbyPage() {
  const session = await auth();
  const currentUserId = session?.user?.id ?? "";
  const isTeacher = session?.user.role === "TEACHER";
  const isStudent = session?.user.role === "STUDENT";

  const levels = await prisma.level.findMany({ orderBy: { order: "asc" } });

  const levelProgress: Record<string, { completed: number; total: number }> = {};
  const overall = { completed: 0, total: 0 };
  let nextClass:
    | { levelId: string; courseId: string; classId: string; title: string }
    | null = null;
  let teacherStats: { courses: number; classes: number; students: number } | null = null;

  if (isStudent) {
    const classes = await prisma.class.findMany({
      orderBy: [
        { course: { level: { order: "asc" } } },
        { course: { order: "asc" } },
        { orderIndex: "asc" },
      ],
      include: {
        course: { include: { level: true } },
        completions: { where: { userId: currentUserId }, select: { id: true } },
      },
    });

    for (const cls of classes) {
      const levelId = cls.course.level.id;
      levelProgress[levelId] ??= { completed: 0, total: 0 };
      levelProgress[levelId].total += 1;
      overall.total += 1;

      if (cls.completions.length > 0) {
        levelProgress[levelId].completed += 1;
        overall.completed += 1;
      } else if (!nextClass) {
        nextClass = {
          levelId,
          courseId: cls.courseId,
          classId: cls.id,
          title: cls.title,
        };
      }
    }
  }

  if (isTeacher) {
    const [courses, classes, students] = await Promise.all([
      prisma.course.count(),
      prisma.class.count(),
      prisma.user.count({ where: { role: "STUDENT" } }),
    ]);
    teacherStats = { courses, classes, students };
  }

  const overallPct = overall.total === 0 ? 0 : Math.round((overall.completed / overall.total) * 100);
  const firstName = session?.user?.name?.split(" ")[0];

  return (
    <div className="flex min-h-screen flex-col bg-sky-50">
      <AppHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8 overflow-hidden rounded-2xl bg-gradient-to-br from-sky-600 to-blue-700 p-6 text-white shadow-sm sm:p-8">
          {firstName && <p className="text-sm font-medium text-sky-100">Hola, {firstName}</p>}
          <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">
            {isTeacher ? "Tu panel de profesor" : "Elegi un nivel para seguir aprendiendo"}
          </h1>
          <p className="mt-2 max-w-xl text-sm text-sky-100">
            {isTeacher
              ? "Gestiona tus niveles, cursos y clases desde aca."
              : "Explora los niveles disponibles, segui tu progreso y retoma donde lo dejaste."}
          </p>

          {isStudent && overall.total > 0 && (
            <div className="mt-6 flex flex-col gap-4 rounded-xl bg-white/10 p-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
              <div className="flex-1">
                <div className="flex items-center justify-between text-sm">
                  <span>Tu progreso general</span>
                  <span className="font-semibold">
                    {overall.completed}/{overall.total} clases
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full rounded-full bg-white transition-all"
                    style={{ width: `${overallPct}%` }}
                  />
                </div>
              </div>
              {nextClass ? (
                <Link
                  href={`/lobby/${nextClass.levelId}/${nextClass.courseId}/${nextClass.classId}`}
                  className="shrink-0 rounded-full bg-white px-4 py-2 text-center text-sm font-semibold text-sky-700 transition hover:bg-sky-50"
                >
                  Continuar: {nextClass.title} &rarr;
                </Link>
              ) : (
                <span className="shrink-0 rounded-full bg-emerald-400/20 px-4 py-2 text-center text-sm font-semibold text-emerald-50">
                  🎉 Completaste todo el contenido disponible
                </span>
              )}
            </div>
          )}

          {isTeacher && teacherStats && (
            <>
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <StatChip label="Niveles" value={levels.length} />
                <StatChip label="Cursos" value={teacherStats.courses} />
                <StatChip label="Clases" value={teacherStats.classes} />
                <StatChip label="Alumnos" value={teacherStats.students} />
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href="/lobby/progreso"
                  className="inline-block rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
                >
                  Ver progreso de alumnos &rarr;
                </Link>
                <Link
                  href="/lobby/matriculas"
                  className="inline-block rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
                >
                  Gestionar matriculas de profesor &rarr;
                </Link>
              </div>
            </>
          )}
        </div>

        <div className="mb-6">
          <h2 className="text-lg font-semibold text-slate-900">Niveles</h2>
          <p className="mt-1 text-sm text-slate-500">Entra a un nivel para ver sus cursos y clases.</p>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {levels.map((level, i) => (
            <LevelCard
              key={level.id}
              level={level}
              accentClass={LEVEL_ACCENTS[i % LEVEL_ACCENTS.length]}
              icon={getLevelIcon(level.name)}
              isTeacher={isTeacher}
              progress={isStudent ? levelProgress[level.id] : undefined}
            />
          ))}
        </div>

        {isTeacher && (
          <div className="mt-8 rounded-xl border border-sky-100 bg-white p-4">
            <h2 className="mb-2 text-sm font-semibold text-slate-700">Crear nivel nuevo</h2>
            <CreateLevelForm />
          </div>
        )}
      </main>
      <InstituteFooter />
    </div>
  );
}
