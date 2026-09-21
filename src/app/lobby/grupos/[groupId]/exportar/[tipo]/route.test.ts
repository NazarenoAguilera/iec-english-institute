import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DeepMockProxy } from "vitest-mock-extended";
import type { PrismaClient } from "@prisma/client";

vi.mock("@/lib/prisma");
vi.mock("@/lib/session", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/lib/export/loaders", () => ({
  loadAttendanceExport: vi.fn().mockResolvedValue([]),
  loadGradesExport: vi.fn().mockResolvedValue([]),
}));

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { GET } from "./route";

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;
const userMock = vi.mocked(getCurrentUser);

const call = (tipo: string) =>
  GET(new Request("http://localhost/x"), { params: Promise.resolve({ groupId: "g1", tipo }) });

function loginAs(role: "TEACHER" | "STUDENT" | "ADMIN", opts: { id?: string; isAdmin?: boolean } = {}) {
  userMock.mockResolvedValue({ id: opts.id ?? "u1", role, isAdmin: opts.isAdmin ?? false } as never);
}

describe("group export route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.group.findUnique.mockResolvedValue({ id: "g1", name: "Basic 1", year: 2026, teacherId: "t1" } as never);
  });

  it("rejects unknown export types", async () => {
    loginAs("ADMIN");
    expect((await call("otra")).status).toBe(404);
  });

  it("rejects anonymous users and students", async () => {
    userMock.mockResolvedValue(null);
    expect((await call("notas")).status).toBe(403);

    loginAs("STUDENT");
    expect((await call("notas")).status).toBe(403);
  });

  it("hides the group from a teacher who does not run it", async () => {
    loginAs("TEACHER", { id: "other" });
    expect((await call("asistencia")).status).toBe(404);
  });

  it("lets the group's teacher and admins download an xlsx", async () => {
    loginAs("TEACHER", { id: "t1" });
    const own = await call("asistencia");
    expect(own.status).toBe(200);
    expect(own.headers.get("content-disposition")).toContain("asistencia-basic-1-2026.xlsx");

    loginAs("ADMIN", { id: "a1" });
    expect((await call("notas")).status).toBe(200);
  });
});
