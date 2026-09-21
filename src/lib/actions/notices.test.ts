import { describe, expect, it, beforeEach, vi } from "vitest";
import type { DeepMockProxy } from "vitest-mock-extended";
import type { PrismaClient } from "@prisma/client";

vi.mock("@/lib/prisma");
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/notify", () => ({ notifyRole: vi.fn(), notifyUsers: vi.fn() }));

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { notifyUsers } from "@/lib/notify";
import { resetTemplate, saveTemplate, sendTestNotice } from "@/lib/actions/notices";

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;
const authMock = vi.mocked(auth as unknown as () => Promise<unknown>);
const notifyMock = vi.mocked(notifyUsers);

function loginAs(role: "TEACHER" | "STUDENT" | "ADMIN", isAdmin = false) {
  authMock.mockResolvedValue({ user: { id: "a1", role } } as never);
  prismaMock.user.findUnique.mockResolvedValue({ id: "a1", name: "Test", role, isAdmin } as never);
}

describe("message templates", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.messageTemplate.upsert.mockResolvedValue({} as never);
    prismaMock.messageTemplate.deleteMany.mockResolvedValue({ count: 1 });
  });

  it("only admins can edit the texts", async () => {
    loginAs("TEACHER");

    await expect(saveTemplate("FEE_FIRST", "Hola")).rejects.toThrow("Solo un administrador");
    await expect(resetTemplate("FEE_FIRST")).rejects.toThrow("Solo un administrador");
    await expect(sendTestNotice("FEE_FIRST", "Hola")).rejects.toThrow("Solo un administrador");
  });

  it("saves a custom text", async () => {
    loginAs("ADMIN");

    await saveTemplate("FEE_SECOND", "  La cuota de {mes} vence el 10.  ");

    expect(prismaMock.messageTemplate.upsert).toHaveBeenCalledWith({
      where: { key: "FEE_SECOND" },
      update: { body: "La cuota de {mes} vence el 10." },
      create: { key: "FEE_SECOND", body: "La cuota de {mes} vence el 10." },
    });
  });

  it("rejects empty, oversized and unknown templates", async () => {
    loginAs("ADMIN");

    await expect(saveTemplate("FEE_FIRST", "   ")).rejects.toThrow("no puede estar vacío");
    await expect(saveTemplate("FEE_FIRST", "x".repeat(501))).rejects.toThrow("hasta 500");
    await expect(saveTemplate("OTHER", "Hola")).rejects.toThrow("no existe");
    expect(prismaMock.messageTemplate.upsert).not.toHaveBeenCalled();
  });

  it("restores the original text by deleting the custom one", async () => {
    loginAs("ADMIN");

    await resetTemplate("EXAM_FEE");

    expect(prismaMock.messageTemplate.deleteMany).toHaveBeenCalledWith({ where: { key: "EXAM_FEE" } });
  });

  it("sends a test only to the admin who asks, clearly marked", async () => {
    loginAs("TEACHER", true);

    await sendTestNotice("EXAM_FEE", "Pagá el examen");

    expect(notifyMock).toHaveBeenCalledWith(["a1"], "EXAM_FEE_REMINDER", "[Prueba] Pagá el examen", "/lobby");
  });
});
