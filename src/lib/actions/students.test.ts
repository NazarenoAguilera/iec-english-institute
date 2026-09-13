import { describe, expect, it, beforeEach, vi } from "vitest";
import type { DeepMockProxy } from "vitest-mock-extended";
import type { PrismaClient } from "@prisma/client";

vi.mock("@/lib/prisma");
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/auth", () => ({ auth: vi.fn() }));

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { deleteStudent } from "@/lib/actions/students";

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;
const authMock = vi.mocked(auth as unknown as () => Promise<unknown>);

function session(role: "TEACHER" | "STUDENT") {
  return { user: { id: "u1", role } } as never;
}

describe("deleteStudent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects when the caller is not a teacher", async () => {
    authMock.mockResolvedValue(session("STUDENT"));

    await expect(deleteStudent("s1")).rejects.toThrow("Solo un profesor puede realizar esta accion");
    expect(prismaMock.user.delete).not.toHaveBeenCalled();
  });

  it("rejects deleting a user that is not a student", async () => {
    authMock.mockResolvedValue(session("TEACHER"));
    prismaMock.user.findUnique.mockResolvedValue({ id: "t2", role: "TEACHER" } as never);

    await expect(deleteStudent("t2")).rejects.toThrow("El alumno no existe");
    expect(prismaMock.user.delete).not.toHaveBeenCalled();
  });

  it("rejects when the student does not exist", async () => {
    authMock.mockResolvedValue(session("TEACHER"));
    prismaMock.user.findUnique.mockResolvedValue(null);

    await expect(deleteStudent("missing")).rejects.toThrow("El alumno no existe");
  });

  it("deletes the student's comments and account together", async () => {
    authMock.mockResolvedValue(session("TEACHER"));
    prismaMock.user.findUnique.mockResolvedValue({ id: "s1", role: "STUDENT" } as never);
    prismaMock.$transaction.mockResolvedValue([] as never);

    await deleteStudent("s1");

    expect(prismaMock.comment.deleteMany).toHaveBeenCalledWith({ where: { authorId: "s1" } });
    expect(prismaMock.user.delete).toHaveBeenCalledWith({ where: { id: "s1" } });
    expect(prismaMock.$transaction).toHaveBeenCalled();
  });
});
