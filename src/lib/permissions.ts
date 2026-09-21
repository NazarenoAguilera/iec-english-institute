import type { Role } from "@prisma/client";

export type Actor = { role: Role; isAdmin?: boolean | null };

export function isStudent(user: Actor | null | undefined): boolean {
  return user?.role === "STUDENT";
}

/** Profesores y administradores: pueden gestionar contenido y sus grupos. */
export function isStaff(user: Actor | null | undefined): boolean {
  return user?.role === "TEACHER" || user?.role === "ADMIN";
}

/** Cuentas que pueden dictar grupos (los administradores puros no). */
export function isTeacherRole(user: Actor | null | undefined): boolean {
  return user?.role === "TEACHER";
}

export function isAdmin(user: Actor | null | undefined): boolean {
  return user?.role === "ADMIN" || user?.isAdmin === true;
}

export function roleLabel(user: Actor): string {
  if (user.role === "ADMIN") return "Administrador/a";
  if (user.role === "TEACHER") return user.isAdmin ? "Profesor/a · Administración" : "Profesor/a";
  return "Alumno/a";
}
