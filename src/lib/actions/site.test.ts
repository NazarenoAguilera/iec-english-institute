import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DeepMockProxy } from "vitest-mock-extended";
import type { PrismaClient } from "@prisma/client";

vi.mock("@/lib/prisma");
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/auth", () => ({ auth: vi.fn() }));

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { saveContactInfo } from "@/lib/actions/site";

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;
const authMock = vi.mocked(auth as unknown as () => Promise<unknown>);

function loginAs(role: "TEACHER" | "ADMIN", isAdmin = false) {
  authMock.mockResolvedValue({ user: { id: "u1", role } } as never);
  prismaMock.user.findUnique.mockResolvedValue({ id: "u1", name: "Test", role, isAdmin } as never);
}

describe("saveContactInfo", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.$transaction.mockResolvedValue([] as never);
  });

  it("is admin-only", async () => {
    loginAs("TEACHER");
    await expect(saveContactInfo({ address: "Calle 1" })).rejects.toThrow("Solo un administrador");
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it("does not save invalid data", async () => {
    loginAs("ADMIN");
    await expect(saveContactInfo({ email: "no-es-un-email" })).rejects.toThrow("email");
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it("saves filled fields and clears the empty ones", async () => {
    loginAs("ADMIN");
    await saveContactInfo({ address: "Calle 1", phone: "", email: "", hours: "" });

    expect(prismaMock.siteSetting.upsert).toHaveBeenCalledWith({
      where: { key: "CONTACT_ADDRESS" },
      update: { value: "Calle 1" },
      create: { key: "CONTACT_ADDRESS", value: "Calle 1" },
    });
    expect(prismaMock.siteSetting.deleteMany).toHaveBeenCalledWith({ where: { key: "CONTACT_PHONE" } });
    expect(prismaMock.siteSetting.deleteMany).toHaveBeenCalledTimes(3);
  });
});
