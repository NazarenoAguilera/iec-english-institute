import Link from "next/link";
import type { LevelKind } from "@prisma/client";
import { Badge, Card } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { formatWeekdays } from "@/lib/schedule";

export const LEVEL_KIND_LABEL: Record<LevelKind, string> = {
  REGULAR: "Inglés",
  CONVERSATION: "Conversation",
  LANGUAGE: "Otro idioma",
};

export function GroupCard({
  group,
}: {
  group: {
    id: string;
    name: string;
    weekdays: number[];
    startTime: string | null;
    room: string | null;
    levelName: string;
    levelKind: LevelKind;
    teacherName: string | null;
    activeStudents?: number;
  };
}) {
  return (
    <Link href={`/lobby/grupos/${group.id}`} className="group block">
      <Card className="h-full transition group-hover:-translate-y-0.5 group-hover:shadow-md">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-slate-900">{group.name}</p>
            <p className="mt-0.5 text-sm text-slate-500">{group.levelName}</p>
          </div>
          <Badge tone={group.levelKind === "REGULAR" ? "sky" : "indigo"}>
            {LEVEL_KIND_LABEL[group.levelKind]}
          </Badge>
        </div>

        <ul className="mt-4 flex flex-col gap-2 text-sm text-slate-600">
          <li className="flex items-center gap-2">
            <Icon name="clock" className="h-4 w-4 text-slate-400" />
            {formatWeekdays(group.weekdays)}
            {group.startTime ? ` · ${group.startTime} hs` : ""}
          </li>
          {group.room && (
            <li className="flex items-center gap-2">
              <Icon name="mapPin" className="h-4 w-4 text-slate-400" />
              {group.room}
            </li>
          )}
          <li className="flex items-center gap-2">
            <Icon name="user" className="h-4 w-4 text-slate-400" />
            {group.teacherName ?? <span className="text-amber-700">Sin profesor asignado</span>}
          </li>
        </ul>

        {group.activeStudents !== undefined && (
          <p className="mt-4 border-t border-slate-100 pt-3 text-xs font-medium text-slate-500">
            {group.activeStudents} alumno{group.activeStudents === 1 ? "" : "s"} activo
            {group.activeStudents === 1 ? "" : "s"}
          </p>
        )}
      </Card>
    </Link>
  );
}
