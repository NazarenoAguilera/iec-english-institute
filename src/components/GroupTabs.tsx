import Link from "next/link";

export type GroupTabId = "alumnos" | "asistencia" | "notas";

const TABS: { id: GroupTabId; label: string; path: string; staffOnly?: boolean }[] = [
  { id: "alumnos", label: "Alumnos", path: "" },
  { id: "asistencia", label: "Asistencia", path: "/asistencia", staffOnly: true },
  { id: "notas", label: "Notas", path: "/notas", staffOnly: true },
];

export function GroupTabs({
  groupId,
  active,
  isStaff,
}: {
  groupId: string;
  active: GroupTabId;
  isStaff: boolean;
}) {
  const tabs = TABS.filter((tab) => isStaff || !tab.staffOnly);

  return (
    <nav aria-label="Secciones del grupo" className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200">
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          href={`/lobby/grupos/${groupId}${tab.path}`}
          aria-current={tab.id === active ? "page" : undefined}
          className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            tab.id === active
              ? "border-brand-600 text-accent-strong"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
