import { cache } from "react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

/**
 * Usuario actual leido desde la base (memoizado por request). Refleja al
 * instante cambios de rol/permisos y detecta cuentas eliminadas que todavia
 * tienen una cookie de sesion valida.
 */
export const getCurrentUser = cache(async () => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;

  return prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isAdmin: true,
      firstName: true,
      lastName: true,
    },
  });
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;
