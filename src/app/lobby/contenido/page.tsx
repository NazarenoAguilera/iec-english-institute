import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { getAllowedLevelIds, canOpenLevel } from "@/lib/access";
import { isStaff, isStudent } from "@/lib/permissions";
import { getLevelIcon } from "@/lib/levelIcons";
import { levelAccentClass } from "@/lib/levelAccent";
import { LevelCard } from "@/components/LevelCard";
import { CreateLevelForm } from "@/components/CreateLevelForm";
import { Card, EmptyState, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Contenido · IEC English Institute" };

export default async function ContentPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const staff = isStaff(user);
  const student = isStudent(user);

  const [levels, allowed] = await Promise.all([
    prisma.level.findMany({ orderBy: [{ order: "asc" }, { name: "asc" }] }),
    getAllowedLevelIds(user),
  ]);

  // Los niveles regulares forman la escalera; Conversation e idiomas cursan aparte y no cuentan.
  const regularIds = levels.filter((level) => level.kind === "REGULAR").map((level) => level.id);

  const levelProgress: Record<string, { completed: number; total: number }> = {};
  if (student) {
    const classes = await prisma.class.findMany({
      select: {
        course: { select: { levelId: true } },
        completions: { where: { userId: user.id }, select: { id: true } },
      },
    });
    for (const cls of classes) {
      const levelId = cls.course.levelId;
      levelProgress[levelId] ??= { completed: 0, total: 0 };
      levelProgress[levelId].total += 1;
      if (cls.completions.length > 0) levelProgress[levelId].completed += 1;
    }
  }

  return (
    <>
      <PageHeader
        title="Contenido"
        description={
          staff
            ? "Los niveles con sus cursos y clases. Podés ordenarlos, editarlos y crear nuevos."
            : "Explorá los niveles, seguí tu progreso y retomá donde lo dejaste."
        }
      />

      {levels.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {levels.map((level, i) => (
            <LevelCard
              key={level.id}
              level={level}
              accentClass={levelAccentClass({
                kind: level.kind,
                regularIndex: regularIds.indexOf(level.id),
                regularCount: regularIds.length,
              })}
              icon={getLevelIcon(level.name)}
              isStaff={staff}
              progress={student ? levelProgress[level.id] : undefined}
              locked={student && !canOpenLevel(allowed, level.id)}
              canMoveUp={i > 0}
              canMoveDown={i < levels.length - 1}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon="book"
          title="Todavía no hay niveles"
          description={staff ? "Creá el primer nivel para empezar a cargar contenido." : "Pronto vas a ver acá los niveles disponibles."}
        />
      )}

      {staff && (
        <Card className="mt-8">
          <h2 className="mb-3 text-sm font-semibold text-slate-800">Crear nivel nuevo</h2>
          <CreateLevelForm />
        </Card>
      )}
    </>
  );
}
