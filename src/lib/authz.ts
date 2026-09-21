import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isAdmin, isStaff } from "@/lib/permissions";

export async function requireUser() {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Necesitas iniciar sesion");
  }
  return session.user;
}

/** Profesor o administrador. */
export async function requireStaff() {
  const session = await auth();
  if (!session?.user || !isStaff(session.user)) {
    throw new Error("Solo un profesor puede realizar esta accion");
  }
  return session.user;
}

/** Profesor o administrador, con sus datos actuales leidos de la base. */
export async function requireStaffActor() {
  const session = await auth();
  if (!session?.user || !isStaff(session.user)) {
    throw new Error("Solo un profesor puede realizar esta accion");
  }

  const current = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, role: true, isAdmin: true },
  });
  if (!current || !isStaff(current)) {
    throw new Error("Solo un profesor puede realizar esta accion");
  }
  return current;
}

/** Administrador. Los permisos se verifican contra la base para que revocarlos sea inmediato. */
export async function requireAdmin() {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Solo un administrador puede realizar esta accion");
  }

  const current = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, role: true, isAdmin: true },
  });
  if (!current || !isAdmin(current)) {
    throw new Error("Solo un administrador puede realizar esta accion");
  }
  return current;
}

/** Administrador o profesor a cargo del grupo. */
export async function requireGroupManager(groupId: string) {
  const session = await auth();
  if (!session?.user || !isStaff(session.user)) {
    throw new Error("Solo un profesor puede realizar esta accion");
  }

  const [current, group] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, name: true, role: true, isAdmin: true },
    }),
    prisma.group.findUnique({ where: { id: groupId }, select: { id: true, name: true, teacherId: true } }),
  ]);

  if (!current || !group) {
    throw new Error("El grupo no existe");
  }
  if (!isAdmin(current) && group.teacherId !== current.id) {
    throw new Error("Solo el profesor del grupo o un administrador puede hacer esto");
  }
  return { user: current, group };
}
