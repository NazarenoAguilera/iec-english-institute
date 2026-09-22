import { describe, expect, it, beforeEach, vi } from "vitest";
import type { DeepMockProxy } from "vitest-mock-extended";
import { Prisma, type PrismaClient } from "@prisma/client";

vi.mock("@/lib/prisma");
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/auth", () => ({ auth: vi.fn() }));

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { createMatricula, deleteMatricula } from "@/lib/actions/matriculas";

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;
const authMock = vi.mocked(auth as unknown as () => Promise<unknown>);

function loginAs(role: "TEACHER" | "STUDENT" | "ADMIN", isAdmin = false) {
  authMock.mockResolvedValue({ user: { id: "u1", role } } as never);
  prismaMock.user.findUnique.mockResolvedValue({ id: "u1", name: "Test", role, isAdmin } as never);
}

const ADMIN_ONLY = "Solo un administrador puede realizar esta accion";

describe("createMatricula", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects when the caller is a teacher without admin permission", async () => {
    loginAs("TEACHER");

    await expect(createMatricula()).rejects.toThrow(ADMIN_ONLY);
    expect(prismaMock.validMatricula.create).not.toHaveBeenCalled();
  });

  it("rejects when there is no session", async () => {
    authMock.mockResolvedValue(null);

    await expect(createMatricula()).rejects.toThrow(ADMIN_ONLY);
  });

  it("issues an unguessable teacher code for an admin", async () => {
    loginAs("ADMIN");
    prismaMock.validMatricula.create.mockResolvedValue({} as never);

    const code = await createMatricula();

    expect(code).toMatch(/^PROF-[0-9A-Z]{8}$/);
    expect(prismaMock.validMatricula.create).toHaveBeenCalledWith({
      data: { code, role: "TEACHER" },
    });
  });

  it("never repeats a code, so nobody can guess the next one from the previous", async () => {
    loginAs("ADMIN");
    prismaMock.validMatricula.create.mockResolvedValue({} as never);

    const codes = new Set<string>();
    for (let i = 0; i < 50; i++) codes.add(await createMatricula());

    expect(codes.size).toBe(50);
  });

  it("lets a teacher with admin permission issue admin codes with their own prefix", async () => {
    loginAs("TEACHER", true);
    prismaMock.validMatricula.create.mockResolvedValue({} as never);

    const code = await createMatricula("ADMIN");

    expect(code).toMatch(/^ADM-[0-9A-Z]{8}$/);
    expect(prismaMock.validMatricula.create).toHaveBeenCalledWith({
      data: { code, role: "ADMIN" },
    });
  });

  it("generates a different code when one somehow collides", async () => {
    loginAs("ADMIN");
    const duplicate = new Prisma.PrismaClientKnownRequestError("duplicate", {
      code: "P2002",
      clientVersion: "6.19.3",
    });
    prismaMock.validMatricula.create
      .mockRejectedValueOnce(duplicate as never)
      .mockResolvedValueOnce({} as never);

    const code = await createMatricula();

    expect(code).toMatch(/^PROF-/);
    const attempts = prismaMock.validMatricula.create.mock.calls.map((c) => c[0].data.code);
    expect(attempts).toHaveLength(2);
    expect(attempts[0]).not.toBe(attempts[1]);
    expect(code).toBe(attempts[1]);
  });
});

describe("deleteMatricula", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects deleting a matricula that is already used", async () => {
    loginAs("ADMIN");
    prismaMock.validMatricula.findUnique.mockResolvedValue({
      id: "m1",
      code: "PROF-0001",
      usedByUserId: "someone",
    } as never);

    await expect(deleteMatricula("m1")).rejects.toThrow(
      "No se puede eliminar una matricula ya utilizada"
    );
    expect(prismaMock.validMatricula.delete).not.toHaveBeenCalled();
  });

  it("deletes an unused matricula", async () => {
    loginAs("ADMIN");
    prismaMock.validMatricula.findUnique.mockResolvedValue({
      id: "m1",
      code: "PROF-0001",
      usedByUserId: null,
    } as never);
    prismaMock.validMatricula.delete.mockResolvedValue({} as never);

    await deleteMatricula("m1");

    expect(prismaMock.validMatricula.delete).toHaveBeenCalledWith({ where: { id: "m1" } });
  });

  it("rejects when the caller is not an admin", async () => {
    loginAs("STUDENT");

    await expect(deleteMatricula("m1")).rejects.toThrow(ADMIN_ONLY);
    expect(prismaMock.validMatricula.findUnique).not.toHaveBeenCalled();
  });
});
