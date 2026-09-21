import { describe, expect, it, beforeEach, vi } from "vitest";
import type { DeepMockProxy } from "vitest-mock-extended";
import type { PrismaClient } from "@prisma/client";

vi.mock("@/lib/prisma");
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/auth", () => ({ auth: vi.fn() }));

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { saveGrades } from "@/lib/actions/grades";

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;
const authMock = vi.mocked(auth as unknown as () => Promise<unknown>);

function loginAs(role: "TEACHER" | "STUDENT" | "ADMIN", id = "t1") {
  authMock.mockResolvedValue({ user: { id, role } } as never);
  prismaMock.user.findUnique.mockResolvedValue({ id, name: "Test", role, isAdmin: false } as never);
}

describe("saveGrades", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.group.findUnique.mockResolvedValue({ id: "g1", name: "1st Year A", teacherId: "t1" } as never);
    prismaMock.enrollment.findMany.mockResolvedValue([
      { id: "e1", student: { id: "s1", firstName: "Ana", lastName: "Acosta" } },
      { id: "e2", student: { id: "s2", firstName: "Bruno", lastName: "Zapata" } },
    ] as never);
    prismaMock.grade.findMany.mockResolvedValue([] as never);
    prismaMock.auditLog.createMany.mockReturnValue({} as never);
    prismaMock.$transaction.mockResolvedValue([] as never);
    prismaMock.grade.upsert.mockReturnValue({} as never);
    prismaMock.grade.deleteMany.mockReturnValue({} as never);
  });

  it("rejects a teacher who does not run the group", async () => {
    loginAs("TEACHER", "other");

    await expect(saveGrades("g1", [{ enrollmentId: "e1", key: "M1:E", value: "8", retaken: false }])).rejects.toThrow(
      "profesor del grupo"
    );
    expect(prismaMock.grade.upsert).not.toHaveBeenCalled();
  });

  it("rejects students", async () => {
    loginAs("STUDENT");

    await expect(saveGrades("g1", [])).rejects.toThrow("Solo un profesor");
  });

  it("stores grades in tenths, accepting a dot as decimal separator", async () => {
    loginAs("TEACHER");

    const result = await saveGrades("g1", [
      { enrollmentId: "e1", key: "M1:E", value: "8,5", retaken: false },
      { enrollmentId: "e2", key: "M1:O", value: "9.8", retaken: false },
      { enrollmentId: "e1", key: "PARCIAL:E", value: "10", retaken: false },
      { enrollmentId: "e1", key: "M2:TP", value: "0", retaken: false },
    ]);

    expect(result).toEqual({ saved: 4 });
    expect(prismaMock.grade.upsert).toHaveBeenCalledWith({
      where: { enrollmentId_key: { enrollmentId: "e1", key: "M1:E" } },
      update: { value: 85, retaken: false, updatedById: "t1" },
      create: { enrollmentId: "e1", key: "M1:E", value: 85, retaken: false, updatedById: "t1" },
    });
    expect(prismaMock.grade.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ update: expect.objectContaining({ value: 98 }) })
    );
    expect(prismaMock.grade.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ update: expect.objectContaining({ value: 100 }) })
    );
    expect(prismaMock.grade.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ update: expect.objectContaining({ value: 0 }) })
    );
  });

  it("replaces a failing grade with the retake and flags it", async () => {
    loginAs("TEACHER");

    await saveGrades("g1", [{ enrollmentId: "e1", key: "M1:E", value: "7", retaken: true }]);

    expect(prismaMock.grade.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ update: { value: 70, retaken: true, updatedById: "t1" } })
    );
  });

  it("clears a grade when the cell is emptied", async () => {
    loginAs("TEACHER");

    const result = await saveGrades("g1", [{ enrollmentId: "e1", key: "M1:E", value: "", retaken: false }]);

    expect(result).toEqual({ saved: 1 });
    expect(prismaMock.grade.deleteMany).toHaveBeenCalledWith({ where: { OR: [{ enrollmentId: "e1", key: "M1:E" }] } });
    expect(prismaMock.grade.upsert).not.toHaveBeenCalled();
  });

  it.each(["0,5", "7,74", "10,1", "abc"])("rejects the invalid grade %s", async (value) => {
    loginAs("TEACHER");

    await expect(saveGrades("g1", [{ enrollmentId: "e1", key: "M1:E", value, retaken: false }])).rejects.toThrow();
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it("rejects cells that do not exist in the sheet", async () => {
    loginAs("TEACHER");

    await expect(
      saveGrades("g1", [{ enrollmentId: "e1", key: "PARCIAL:A", value: "8", retaken: false }])
    ).rejects.toThrow("no existe en la planilla");
  });

  it("rejects students that are not in the group", async () => {
    loginAs("TEACHER");

    await expect(
      saveGrades("g1", [{ enrollmentId: "intruder", key: "M1:E", value: "8", retaken: false }])
    ).rejects.toThrow("no pertenece a este grupo");
  });

  it("does nothing for an empty change list", async () => {
    loginAs("TEACHER");

    expect(await saveGrades("g1", [])).toEqual({ saved: 0 });
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });
});

describe("saveGrades history", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    loginAs("TEACHER");
    prismaMock.group.findUnique.mockResolvedValue({ id: "g1", name: "1st Year A", teacherId: "t1" } as never);
    prismaMock.enrollment.findMany.mockResolvedValue([
      { id: "e1", student: { id: "s1", firstName: "Ana", lastName: "Acosta" } },
    ] as never);
    prismaMock.$transaction.mockResolvedValue([] as never);
    prismaMock.grade.upsert.mockReturnValue({} as never);
    prismaMock.grade.deleteMany.mockReturnValue({} as never);
    prismaMock.auditLog.createMany.mockReturnValue({} as never);
  });

  it("records who changed which grade, from what to what", async () => {
    prismaMock.grade.findMany.mockResolvedValue([{ enrollmentId: "e1", key: "M1:E", value: 70, retaken: false }] as never);

    await saveGrades("g1", [{ enrollmentId: "e1", key: "M1:E", value: "8,5", retaken: false }]);

    expect(prismaMock.auditLog.createMany).toHaveBeenCalledWith({
      data: [
        {
          kind: "GRADE",
          studentId: "s1",
          studentName: "Acosta, Ana",
          summary: "Módulo 1 · Escrita: cambió de 7 a 8,5",
          actorId: "t1",
          actorName: "Test",
          groupId: "g1",
          groupName: "1st Year A",
        },
      ],
    });
  });

  it("writes nothing to the history when the grade did not really change", async () => {
    prismaMock.grade.findMany.mockResolvedValue([{ enrollmentId: "e1", key: "M1:E", value: 85, retaken: false }] as never);

    await saveGrades("g1", [{ enrollmentId: "e1", key: "M1:E", value: "8.5", retaken: false }]);

    expect(prismaMock.auditLog.createMany).not.toHaveBeenCalled();
  });
});
