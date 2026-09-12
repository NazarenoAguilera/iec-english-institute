import { Prisma } from "@prisma/client";

const GENERIC_MESSAGE = "Ocurrio un error inesperado. Intenta de nuevo.";

/**
 * Translates an unexpected error (e.g. a raw Prisma exception) into a safe,
 * user-facing message, logging the original error server-side so it's still
 * visible in the server logs without leaking internals to the client.
 */
export function toActionError(err: unknown, context: string): Error {
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
    const fields = (err.meta?.target as string[] | undefined)?.join(", ");
    return new Error(
      fields ? `Ya existe un registro con ese valor (${fields}).` : "Ya existe un registro con ese valor."
    );
  }

  console.error(`[${context}]`, err);
  return new Error(GENERIC_MESSAGE);
}
