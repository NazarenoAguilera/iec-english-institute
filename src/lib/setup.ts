export type SetupCounts = {
  year: number;
  hasAcademicYear: boolean;
  nonClassDays: number;
  groups: number;
  groupsWithoutTeacher: number;
  activeStudents: number;
  customTemplates: number;
  hasContact: boolean;
};

export type SetupStep = {
  key: string;
  title: string;
  detail: string;
  href: string;
  done: boolean;
  optional?: boolean;
};

/** Pasos para dejar el año lectivo listo. El de los textos de avisos es opcional: hay textos por defecto. */
export function buildSetupSteps(c: SetupCounts): SetupStep[] {
  return [
    {
      key: "year",
      title: `Cargar el ciclo lectivo ${c.year}`,
      detail: c.hasAcademicYear
        ? "Inicio y fin de clases cargados."
        : "Fechas de inicio y fin de clases. Sin esto la asistencia muestra todos los días.",
      href: "/lobby/administracion/calendario",
      done: c.hasAcademicYear,
    },
    {
      key: "holidays",
      title: "Cargar feriados y receso invernal",
      detail:
        c.nonClassDays > 0
          ? `${c.nonClassDays} fecha${c.nonClassDays === 1 ? "" : "s"} sin clases cargada${c.nonClassDays === 1 ? "" : "s"}.`
          : "Los días sin clases no cuentan para las faltas ni para el aviso a los profesores.",
      href: "/lobby/administracion/calendario",
      done: c.nonClassDays > 0,
    },
    {
      key: "groups",
      title: "Crear los grupos y asignar profesor",
      detail:
        c.groups === 0
          ? "Cada grupo con su nivel, días y horario."
          : c.groupsWithoutTeacher > 0
            ? `${c.groupsWithoutTeacher} de ${c.groups} grupo${c.groups === 1 ? "" : "s"} sin profesor asignado.`
            : `${c.groups} grupo${c.groups === 1 ? "" : "s"} con profesor asignado.`,
      href: "/lobby/grupos",
      done: c.groups > 0 && c.groupsWithoutTeacher === 0,
    },
    {
      key: "students",
      title: "Cargar las listas de alumnos",
      detail:
        c.activeStudents > 0
          ? `${c.activeStudents} alumno${c.activeStudents === 1 ? "" : "s"} activo${c.activeStudents === 1 ? "" : "s"} en grupos.`
          : "Cada profesor puede cargar la lista de sus grupos.",
      href: "/lobby/grupos",
      done: c.activeStudents > 0,
    },
    {
      key: "notices",
      title: "Revisar los textos de los avisos de pago",
      detail:
        c.customTemplates > 0
          ? "Ya personalizaste los textos."
          : "Se usan los textos por defecto hasta que los edites.",
      href: "/lobby/administracion/avisos",
      done: c.customTemplates > 0,
      optional: true,
    },
    {
      key: "contact",
      title: "Cargar los datos de contacto del instituto",
      detail: c.hasContact
        ? "Ya se muestran en el pie de página."
        : "Dirección, teléfono y email para el pie de página. Mientras tanto no se muestra nada.",
      href: "/lobby/administracion/contacto",
      done: c.hasContact,
      optional: true,
    },
  ];
}

/** El recuadro se muestra mientras falte algún paso obligatorio. */
export function setupPending(steps: SetupStep[]): boolean {
  return steps.some((s) => !s.done && !s.optional);
}
