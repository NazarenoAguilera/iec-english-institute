import { describe, expect, it, beforeEach, vi } from "vitest";
import type { DeepMockProxy } from "vitest-mock-extended";
import type { PrismaClient } from "@prisma/client";

vi.mock("@/lib/prisma");
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/auth", () => ({ auth: vi.fn() }));

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { deleteRosterStudent, deleteStudent, deleteStudentsWithoutGroup } from "@/lib/actions/students";

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;
const authMock = vi.mocked(auth as unknown as () => Promise<unknown>);

function loginAs(role: "TEACHER" | "STUDENT" | "ADMIN", isAdmin = false) {
  authMock.mockResolvedValue({ user: { id: "u1", role } } as never);
  return { id: "u1", name: "Test", role, isAdmin };
}

describe("deleteStudent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects when the caller is not an admin", async () => {
    const me = loginAs("TEACHER");
    prismaMock.user.findUnique.mockResolvedValue(me as never);

    await expect(deleteStudent("s1")).rejects.toThrow("Solo un administrador puede realizar esta accion");
    expect(prismaMock.user.delete).not.toHaveBeenCalled();
  });

  it("rejects deleting a user that is not a student", async () => {
    const me = loginAs("ADMIN");
    prismaMock.user.findUnique
      .mockResolvedValueOnce(me as never)
      .mockResolvedValueOnce({ id: "t2", role: "TEACHER" } as never);

    await expect(deleteStudent("t2")).rejects.toThrow("El alumno no existe");
    expect(prismaMock.user.delete).not.toHaveBeenCalled();
  });

  it("rejects when the student does not exist", async () => {
    const me = loginAs("ADMIN");
    prismaMock.user.findUnique.mockResolvedValueOnce(me as never).mockResolvedValueOnce(null);

    await expect(deleteStudent("missing")).rejects.toThrow("El alumno no existe");
  });

  it("deletes the student's comments and account together", async () => {
    const me = loginAs("TEACHER", true);
    prismaMock.user.findUnique
      .mockResolvedValueOnce(me as never)
      .mockResolvedValueOnce({ id: "s1", role: "STUDENT" } as never);
    prismaMock.$transaction.mockResolvedValue([] as never);

    await deleteStudent("s1");

    expect(prismaMock.comment.deleteMany).toHaveBeenCalledWith({ where: { authorId: "s1" } });
    expect(prismaMock.user.delete).toHaveBeenCalledWith({ where: { id: "s1" } });
    expect(prismaMock.$transaction).toHaveBeenCalled();
  });
});

describe("deleteRosterStudent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("is admin-only", async () => {
    const me = loginAs("TEACHER");
    prismaMock.user.findUnique.mockResolvedValue(me as never);

    await expect(deleteRosterStudent("s1")).rejects.toThrow("Solo un administrador");
    expect(prismaMock.student.delete).not.toHaveBeenCalled();
  });

  it("deletes the roster entry for an admin", async () => {
    const me = loginAs("ADMIN");
    prismaMock.user.findUnique.mockResolvedValue(me as never);
    prismaMock.student.delete.mockResolvedValue({} as never);

    await deleteRosterStudent("s1");

    expect(prismaMock.student.delete).toHaveBeenCalledWith({ where: { id: "s1" } });
  });

  it("removes only the students that are in no group at all", async () => {
    const me = loginAs("ADMIN");
    prismaMock.user.findUnique.mockResolvedValue(me as never);
    prismaMock.student.deleteMany.mockResolvedValue({ count: 3 });

    expect(await deleteStudentsWithoutGroup()).toBe(3);
    expect(prismaMock.student.deleteMany).toHaveBeenCalledWith({ where: { enrollments: { none: {} } } });
  });

  it("cannot mass-delete without admin permission", async () => {
    const me = loginAs("TEACHER");
    prismaMock.user.findUnique.mockResolvedValue(me as never);

    await expect(deleteStudentsWithoutGroup()).rejects.toThrow("Solo un administrador");
    expect(prismaMock.student.deleteMany).not.toHaveBeenCalled();
  });
});
