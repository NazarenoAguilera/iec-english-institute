import { describe, expect, it, beforeEach, vi } from "vitest";
import type { DeepMockProxy } from "vitest-mock-extended";
import type { PrismaClient } from "@prisma/client";

vi.mock("@/lib/prisma");
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/auth", () => ({ auth: vi.fn() }));

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { setUserAdmin } from "@/lib/actions/admin";

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;
const authMock = vi.mocked(auth as unknown as () => Promise<unknown>);

function loginAsAdmin() {
  authMock.mockResolvedValue({ user: { id: "a1", role: "ADMIN" } } as never);
  return { id: "a1", name: "Admin", role: "ADMIN", isAdmin: false };
}

describe("setUserAdmin", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects callers without admin permission", async () => {
    authMock.mockResolvedValue({ user: { id: "t1", role: "TEACHER" } } as never);
    prismaMock.user.findUnique.mockResolvedValue({ id: "t1", role: "TEACHER", isAdmin: false } as never);

    await expect(setUserAdmin("t2", true)).rejects.toThrow("Solo un administrador");
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it("promotes a teacher", async () => {
    prismaMock.user.findUnique
      .mockResolvedValueOnce(loginAsAdmin() as never)
      .mockResolvedValueOnce({ id: "t2", role: "TEACHER", isAdmin: false } as never);
    prismaMock.user.update.mockResolvedValue({} as never);

    await setUserAdmin("t2", true);

    expect(prismaMock.user.update).toHaveBeenCalledWith({ where: { id: "t2" }, data: { isAdmin: true } });
  });

  it("only changes the flag on teacher accounts", async () => {
    prismaMock.user.findUnique
      .mockResolvedValueOnce(loginAsAdmin() as never)
      .mockResolvedValueOnce({ id: "s1", role: "STUDENT", isAdmin: false } as never);

    await expect(setUserAdmin("s1", true)).rejects.toThrow("cuentas de profesor");
  });

  it("never removes the last administrator", async () => {
    prismaMock.user.findUnique
      .mockResolvedValueOnce({ id: "t1", name: "Ana", role: "TEACHER", isAdmin: true } as never)
      .mockResolvedValueOnce({ id: "t1", role: "TEACHER", isAdmin: true } as never);
    authMock.mockResolvedValue({ user: { id: "t1", role: "TEACHER" } } as never);
    prismaMock.user.count.mockResolvedValue(0);

    await expect(setUserAdmin("t1", false)).rejects.toThrow("al menos un administrador");
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it("allows removing an admin when others remain", async () => {
    prismaMock.user.findUnique
      .mockResolvedValueOnce(loginAsAdmin() as never)
      .mockResolvedValueOnce({ id: "t2", role: "TEACHER", isAdmin: true } as never);
    prismaMock.user.count.mockResolvedValue(2);
    prismaMock.user.update.mockResolvedValue({} as never);

    await setUserAdmin("t2", false);

    expect(prismaMock.user.update).toHaveBeenCalledWith({ where: { id: "t2" }, data: { isAdmin: false } });
  });
});
