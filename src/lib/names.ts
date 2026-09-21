/** Minusculas, sin tildes y sin espacios repetidos: para comparar nombres. */
export function normalizeName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function fullName(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`.replace(/\s+/g, " ").trim();
}

/** "Apellido, Nombre": el formato en que las planillas ordenan a los alumnos. */
export function listName(firstName: string, lastName: string): string {
  return `${lastName}, ${firstName}`;
}

export function compareByLastName(
  a: { lastName: string; firstName: string },
  b: { lastName: string; firstName: string }
): number {
  return (
    a.lastName.localeCompare(b.lastName, "es", { sensitivity: "base" }) ||
    a.firstName.localeCompare(b.firstName, "es", { sensitivity: "base" })
  );
}

export function initials(name: string): string {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?"
  );
}

/**
 * Separa una linea pegada desde una planilla. Acepta "Apellido, Nombre",
 * "Apellido<TAB>Nombre" y "Apellido;Nombre".
 */
export function parseRosterLine(line: string): { lastName: string; firstName: string } | null {
  const parts = line
    .split(/[\t,;]/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length < 2) return null;
  const [lastName, ...rest] = parts;
  return { lastName, firstName: rest.join(" ") };
}
