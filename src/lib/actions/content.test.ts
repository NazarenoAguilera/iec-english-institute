import { describe, expect, it, beforeEach, vi } from "vitest";
import type { DeepMockProxy } from "vitest-mock-extended";
import type { PrismaClient } from "@prisma/client";

vi.mock("@/lib/prisma");
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/actions/notifications", () => ({ notifyRole: vi.fn() }));
// content.ts imports this at module scope; without the mock, importing it
// here would construct a real Supabase client (and its realtime websocket),
// which is unnecessary for these tests and breaks in some Node/CI runtimes.
vi.mock("@/lib/supabaseAdmin", () => ({ supabaseAdmin: {}, STORAGE_BUCKET: "test-bucket" }));

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { notifyRole } from "@/lib/actions/notifications";
import {
  deleteClass,
  addComment,
  createClassesBulk,
  createLevel,
  deleteLevel,
} from "@/lib/actions/content";

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;
const authMock = vi.mocked(auth as unknown as () => Promise<unknown>);
const notifyRoleMock = vi.mocked(notifyRole);

function session(role: "TEACHER" | "STUDENT", overrides: Record<string, unknown> = {}) {
  return { user: { id: "u1", name: "Usuario Test", role, ...overrides } } as never;
}

describe("deleteClass (permission check)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects when the caller is a student", async () => {
    authMock.mockResolvedValue(session("STUDENT"));

    await expect(deleteClass("l1", "c1", "cl1")).rejects.toThrow(
      "Solo un profesor puede realizar esta accion"
    );
    expect(prismaMock.class.delete).not.toHaveBeenCalled();
  });

  it("rejects when there is no session", async () => {
    authMock.mockResolvedValue(null);

    await expect(deleteClass("l1", "c1", "cl1")).rejects.toThrow(
      "Solo un profesor puede realizar esta accion"
    );
  });

  it("deletes the class when the caller is a teacher", async () => {
    authMock.mockResolvedValue(session("TEACHER"));
    prismaMock.class.delete.mockResolvedValue({} as never);

    await deleteClass("l1", "c1", "cl1");

    expect(prismaMock.class.delete).toHaveBeenCalledWith({ where: { id: "cl1" } });
  });
});

describe("addComment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.class.findUnique.mockResolvedValue({ title: "Clase de prueba" } as never);
  });

  it("rejects when there is no session", async () => {
    authMock.mockResolvedValue(null);

    await expect(addComment("l1", "c1", "cl1", "hola")).rejects.toThrow("Necesitas iniciar sesion");
    expect(prismaMock.comment.create).not.toHaveBeenCalled();
  });

  it("notifies teachers when a student comments", async () => {
    authMock.mockResolvedValue(session("STUDENT", { name: "Carlos" }));
    prismaMock.comment.create.mockResolvedValue({} as never);

    await addComment("l1", "c1", "cl1", "Tengo una duda");

    expect(notifyRoleMock).toHaveBeenCalledWith(
      "TEACHER",
      "NEW_COMMENT",
      expect.stringContaining("Clase de prueba"),
      "/lobby/l1/c1/cl1"
    );
  });

  it("does not notify anyone when a teacher comments", async () => {
    authMock.mockResolvedValue(session("TEACHER"));
    prismaMock.comment.create.mockResolvedValue({} as never);

    await addComment("l1", "c1", "cl1", "Buen trabajo");

    expect(notifyRoleMock).not.toHaveBeenCalled();
  });
});

describe("createClassesBulk", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects when the caller is not a teacher", async () => {
    authMock.mockResolvedValue(session("STUDENT"));

    await expect(createClassesBulk("l1", "c1", "Leccion 1\nLeccion 2")).rejects.toThrow(
      "Solo un profesor puede realizar esta accion"
    );
    expect(prismaMock.class.createMany).not.toHaveBeenCalled();
  });

  it("rejects an empty list", async () => {
    authMock.mockResolvedValue(session("TEACHER"));

    await expect(createClassesBulk("l1", "c1", "   \n  ")).rejects.toThrow(
      "Pega al menos un titulo de clase, uno por linea"
    );
  });

  it("parses one title per line, with an optional description after '|'", async () => {
    authMock.mockResolvedValue(session("TEACHER"));
    prismaMock.class.count.mockResolvedValue(3);
    prismaMock.class.createMany.mockResolvedValue({ count: 2 } as never);

    const created = await createClassesBulk(
      "l1",
      "c1",
      "Leccion 4 | Pasado simple\nLeccion 5"
    );

    expect(created).toBe(2);
    expect(prismaMock.class.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({ title: "Leccion 4", description: "Pasado simple", orderIndex: 3 }),
        expect.objectContaining({ title: "Leccion 5", description: null, orderIndex: 4 }),
      ],
    });
    expect(notifyRoleMock).toHaveBeenCalledWith(
      "STUDENT",
      "NEW_CONTENT",
      expect.stringContaining("2 clases nuevas"),
      "/lobby/l1/c1"
    );
  });

  it("rejects more than the max allowed classes per batch", async () => {
    authMock.mockResolvedValue(session("TEACHER"));
    const tooMany = Array.from({ length: 51 }, (_, i) => `Leccion ${i + 1}`).join("\n");

    await expect(createClassesBulk("l1", "c1", tooMany)).rejects.toThrow(
      "Podes cargar hasta 50 clases a la vez"
    );
    expect(prismaMock.class.createMany).not.toHaveBeenCalled();
  });
});

describe("createLevel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects when the caller is not a teacher", async () => {
    authMock.mockResolvedValue(session("STUDENT"));

    await expect(createLevel("C2")).rejects.toThrow("Solo un profesor puede realizar esta accion");
    expect(prismaMock.level.create).not.toHaveBeenCalled();
  });

  it("creates the level at the end of the existing order", async () => {
    authMock.mockResolvedValue(session("TEACHER"));
    prismaMock.level.count.mockResolvedValue(7);
    prismaMock.level.create.mockResolvedValue({} as never);

    await createLevel("C2");

    expect(prismaMock.level.create).toHaveBeenCalledWith({ data: { name: "C2", order: 7 } });
  });
});

describe("deleteLevel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects when the caller is not a teacher", async () => {
    authMock.mockResolvedValue(session("STUDENT"));

    await expect(deleteLevel("l1")).rejects.toThrow("Solo un profesor puede realizar esta accion");
    expect(prismaMock.level.delete).not.toHaveBeenCalled();
  });

  it("deletes the level when the caller is a teacher", async () => {
    authMock.mockResolvedValue(session("TEACHER"));
    prismaMock.level.delete.mockResolvedValue({} as never);

    await deleteLevel("l1");

    expect(prismaMock.level.delete).toHaveBeenCalledWith({ where: { id: "l1" } });
  });
});
