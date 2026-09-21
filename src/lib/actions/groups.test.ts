import { describe, expect, it, beforeEach, vi } from "vitest";
import type { DeepMockProxy } from "vitest-mock-extended";
import type { PrismaClient } from "@prisma/client";

vi.mock("@/lib/prisma");
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/auth", () => ({ auth: vi.fn() }));

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import {
  addStudentsBulk,
  createGroup,
  deleteGroup,
  enrollExistingStudent,
  linkStudentAccount,
  removeEnrollment,
  setEnrollmentStatus,
  updateGroup,
} from "@/lib/actions/groups";

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;
const authMock = vi.mocked(auth as unknown as () => Promise<unknown>);

type Role = "TEACHER" | "STUDENT" | "ADMIN";

function loginAs(role: Role, opts: { id?: string; isAdmin?: boolean } = {}) {
  const id = opts.id ?? "u1";
  const current = { id, name: "Test", role, isAdmin: opts.isAdmin ?? false };
  authMock.mockResolvedValue({ user: { id, role } } as never);
  return current;
}

const validGroup = {
  name: "1st Year A",
  levelId: "level1",
  weekdays: [3, 1],
  startTime: "15:30",
  room: "Aula 3",
};

describe("createGroup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.level.findUnique.mockResolvedValue({ id: "level1" } as never);
    prismaMock.group.create.mockResolvedValue({ id: "g1" } as never);
  });

  it("rejects students", async () => {
    loginAs("STUDENT");

    await expect(createGroup(validGroup)).rejects.toThrow("Solo un profesor puede realizar esta accion");
    expect(prismaMock.group.create).not.toHaveBeenCalled();
  });

  it("makes a teacher the owner of the group they create, ignoring any requested teacher", async () => {
    prismaMock.user.findUnique.mockResolvedValue(loginAs("TEACHER", { id: "t1" }) as never);

    await createGroup({ ...validGroup, teacherId: "someone-else" });

    expect(prismaMock.group.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        teacherId: "t1",
        weekdays: [1, 3],
        startTime: "15:30",
      }),
    });
  });

  it("lets an admin assign any teacher", async () => {
    const admin = loginAs("ADMIN", { id: "a1" });
    prismaMock.user.findUnique
      .mockResolvedValueOnce(admin as never)
      .mockResolvedValueOnce({ role: "TEACHER" } as never);

    await createGroup({ ...validGroup, teacherId: "t9" });

    expect(prismaMock.group.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ teacherId: "t9" }),
    });
  });

  it("rejects assigning someone who is not a teacher", async () => {
    const admin = loginAs("ADMIN", { id: "a1" });
    prismaMock.user.findUnique
      .mockResolvedValueOnce(admin as never)
      .mockResolvedValueOnce({ role: "STUDENT" } as never);

    await expect(createGroup({ ...validGroup, teacherId: "s1" })).rejects.toThrow("no es un profesor");
    expect(prismaMock.group.create).not.toHaveBeenCalled();
  });

  it("requires at least one class day", async () => {
    prismaMock.user.findUnique.mockResolvedValue(loginAs("TEACHER") as never);

    await expect(createGroup({ ...validGroup, weekdays: [] })).rejects.toThrow("al menos un día");
  });

  it("rejects a malformed start time", async () => {
    prismaMock.user.findUnique.mockResolvedValue(loginAs("TEACHER") as never);

    await expect(createGroup({ ...validGroup, startTime: "25:99" })).rejects.toThrow("HH:MM");
  });
});

describe("updateGroup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.level.findUnique.mockResolvedValue({ id: "level1" } as never);
    prismaMock.group.update.mockResolvedValue({} as never);
  });

  it("rejects a teacher who does not run the group", async () => {
    prismaMock.user.findUnique.mockResolvedValue(loginAs("TEACHER", { id: "t1" }) as never);
    prismaMock.group.findUnique.mockResolvedValue({ id: "g1", teacherId: "t2" } as never);

    await expect(updateGroup("g1", validGroup)).rejects.toThrow("profesor del grupo");
    expect(prismaMock.group.update).not.toHaveBeenCalled();
  });

  it("keeps the current teacher when a non-admin tries to reassign", async () => {
    prismaMock.user.findUnique.mockResolvedValue(loginAs("TEACHER", { id: "t1" }) as never);
    prismaMock.group.findUnique.mockResolvedValue({ id: "g1", teacherId: "t1" } as never);

    await updateGroup("g1", { ...validGroup, teacherId: "t2" });

    expect(prismaMock.group.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ teacherId: "t1" }) })
    );
  });

  it("lets a teacher with admin permission edit any group", async () => {
    prismaMock.user.findUnique.mockResolvedValue(loginAs("TEACHER", { id: "t1", isAdmin: true }) as never);
    prismaMock.group.findUnique.mockResolvedValue({ id: "g1", teacherId: "t2" } as never);

    await updateGroup("g1", validGroup);

    expect(prismaMock.group.update).toHaveBeenCalled();
  });
});

describe("deleteGroup and removeEnrollment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("only admins can delete a group", async () => {
    prismaMock.user.findUnique.mockResolvedValue(loginAs("TEACHER") as never);

    await expect(deleteGroup("g1")).rejects.toThrow("Solo un administrador");
    expect(prismaMock.group.delete).not.toHaveBeenCalled();
  });

  it("deletes the group for an admin", async () => {
    prismaMock.user.findUnique.mockResolvedValue(loginAs("ADMIN") as never);
    prismaMock.group.delete.mockResolvedValue({} as never);

    await deleteGroup("g1");

    expect(prismaMock.group.delete).toHaveBeenCalledWith({ where: { id: "g1" } });
  });

  it("only admins can remove an enrollment for good", async () => {
    prismaMock.user.findUnique.mockResolvedValue(loginAs("TEACHER") as never);

    await expect(removeEnrollment("e1")).rejects.toThrow("Solo un administrador");
  });
});

describe("enrolling students", () => {
  const groupOfLevel = (kind: "REGULAR" | "CONVERSATION" | "LANGUAGE", levelId = "level2") => ({
    id: "g2",
    year: 2026,
    level: { id: levelId, kind },
  });

  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.user.findUnique.mockResolvedValue(loginAs("ADMIN") as never);
    prismaMock.group.findUnique.mockResolvedValue({ id: "g2", teacherId: null } as never);
    prismaMock.student.findUnique.mockResolvedValue({ id: "s1" } as never);
    prismaMock.enrollment.findUnique.mockResolvedValue(null);
  });

  function stubGroupLoad(kind: "REGULAR" | "CONVERSATION" | "LANGUAGE") {
    // requireGroupManager y loadTarget consultan ambos el grupo.
    prismaMock.group.findUnique.mockResolvedValue({
      ...groupOfLevel(kind),
      teacherId: null,
    } as never);
  }

  it("blocks enrolling in a second English level", async () => {
    stubGroupLoad("REGULAR");
    prismaMock.enrollment.findMany.mockResolvedValue([
      { group: { name: "1st Year A", levelId: "level1", level: { kind: "REGULAR" } } },
    ] as never);

    await expect(enrollExistingStudent("g2", "s1")).rejects.toThrow("1st Year A");
    expect(prismaMock.enrollment.create).not.toHaveBeenCalled();
  });

  it("allows adding Conversation on top of an English level", async () => {
    stubGroupLoad("CONVERSATION");
    prismaMock.enrollment.findMany.mockResolvedValue([
      { group: { name: "1st Year A", levelId: "level1", level: { kind: "REGULAR" } } },
    ] as never);
    prismaMock.enrollment.create.mockResolvedValue({} as never);

    await enrollExistingStudent("g2", "s1");

    expect(prismaMock.enrollment.create).toHaveBeenCalledWith({ data: { groupId: "g2", studentId: "s1" } });
  });

  it("rejects a student that is already in the group", async () => {
    stubGroupLoad("CONVERSATION");
    prismaMock.enrollment.findUnique.mockResolvedValue({ id: "e1" } as never);

    await expect(enrollExistingStudent("g2", "s1")).rejects.toThrow("ya está en este grupo");
  });

  it("blocks reactivating a dropped student who now studies another English level", async () => {
    prismaMock.enrollment.findUnique.mockResolvedValue({ id: "e1", groupId: "g2", studentId: "s1" } as never);
    stubGroupLoad("REGULAR");
    prismaMock.enrollment.findMany.mockResolvedValue([
      { group: { name: "2nd Year B", levelId: "level3", level: { kind: "REGULAR" } } },
    ] as never);

    await expect(setEnrollmentStatus("e1", "ACTIVE")).rejects.toThrow("2nd Year B");
    expect(prismaMock.enrollment.update).not.toHaveBeenCalled();
  });

  it("marks a student as dropped with a date", async () => {
    prismaMock.enrollment.findUnique.mockResolvedValue({ id: "e1", groupId: "g2", studentId: "s1" } as never);
    prismaMock.enrollment.update.mockResolvedValue({} as never);

    await setEnrollmentStatus("e1", "DROPPED");

    expect(prismaMock.enrollment.update).toHaveBeenCalledWith({
      where: { id: "e1" },
      data: { status: "DROPPED", droppedAt: expect.any(Date) },
    });
  });
});

describe("addStudentsBulk", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.user.findUnique.mockResolvedValue(loginAs("ADMIN") as never);
    prismaMock.group.findUnique.mockResolvedValue({
      id: "g1",
      teacherId: null,
      year: 2026,
      level: { id: "level1", kind: "REGULAR" },
    } as never);
    prismaMock.student.findMany.mockResolvedValue([]);
    prismaMock.$transaction.mockImplementation((cb) =>
      (cb as (tx: typeof prismaMock) => unknown)(prismaMock) as never
    );
    prismaMock.student.createManyAndReturn.mockImplementation(((args: { data: unknown[] }) =>
      Promise.resolve(args.data.map((_, i) => ({ id: `new${i}` })))) as never);
    prismaMock.enrollment.createMany.mockResolvedValue({ count: 0 });
    prismaMock.enrollment.create.mockResolvedValue({} as never);
  });

  it("rejects an empty paste", async () => {
    await expect(addStudentsBulk("g1", "  \n ")).rejects.toThrow("Pegá al menos un alumno");
  });

  it("creates new students from Apellido, Nombre lines and reports malformed ones", async () => {
    const result = await addStudentsBulk("g1", "Campanello, Julieta\nMercado\tVictoria\nSoloUnNombre");

    expect(result.added).toBe(2);
    expect(result.skipped).toHaveLength(1);
    expect(prismaMock.student.createManyAndReturn).toHaveBeenCalledWith({
      data: [
        { firstName: "Julieta", lastName: "Campanello" },
        { firstName: "Victoria", lastName: "Mercado" },
      ],
      select: { id: true },
    });
    expect(prismaMock.enrollment.createMany).toHaveBeenCalledWith({
      data: [
        { groupId: "g1", studentId: "new0" },
        { groupId: "g1", studentId: "new1" },
      ],
    });
  });

  it("reuses an existing student with the same name (ignoring accents and case)", async () => {
    prismaMock.student.findMany.mockResolvedValue([
      { id: "existing", firstName: "Agustín", lastName: "Pérez" },
    ] as never);
    prismaMock.enrollment.findUnique.mockResolvedValue(null);
    prismaMock.enrollment.findMany.mockResolvedValue([]);

    const result = await addStudentsBulk("g1", "PEREZ, agustin");

    expect(result.reused).toBe(1);
    expect(result.added).toBe(0);
    expect(prismaMock.student.createManyAndReturn).not.toHaveBeenCalled();
    expect(prismaMock.enrollment.create).toHaveBeenCalledWith({ data: { groupId: "g1", studentId: "existing" } });
  });

  it("skips ambiguous names instead of guessing", async () => {
    prismaMock.student.findMany.mockResolvedValue([
      { id: "a", firstName: "Ana", lastName: "Gómez" },
      { id: "b", firstName: "Ana", lastName: "Gomez" },
    ] as never);

    const result = await addStudentsBulk("g1", "Gómez, Ana");

    expect(result.added).toBe(0);
    expect(result.skipped[0]).toContain("varios alumnos");
  });

  it("skips a name that appears twice in the same paste", async () => {
    const result = await addStudentsBulk("g1", "Rincón, Franco\nRINCON, franco");

    expect(result.added).toBe(1);
    expect(result.skipped[0]).toContain("repetido");
  });

  it("limits how many students can be pasted at once", async () => {
    const tooMany = Array.from({ length: 101 }, (_, i) => `Apellido${i}, Nombre${i}`).join("\n");

    await expect(addStudentsBulk("g1", tooMany)).rejects.toThrow("hasta 100");
  });
});

describe("linkStudentAccount", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("links a free student account to an unlinked list entry", async () => {
    prismaMock.user.findUnique
      .mockResolvedValueOnce(loginAs("ADMIN") as never)
      .mockResolvedValueOnce({ role: "STUDENT", student: null } as never);
    prismaMock.student.findUnique.mockResolvedValue({ userId: null } as never);
    prismaMock.student.update.mockResolvedValue({} as never);

    await linkStudentAccount("s1", "u9");

    expect(prismaMock.student.update).toHaveBeenCalledWith({ where: { id: "s1" }, data: { userId: "u9" } });
  });

  it("refuses an account that is already linked to someone else", async () => {
    prismaMock.user.findUnique
      .mockResolvedValueOnce(loginAs("ADMIN") as never)
      .mockResolvedValueOnce({ role: "STUDENT", student: { id: "other" } } as never);
    prismaMock.student.findUnique.mockResolvedValue({ userId: null } as never);

    await expect(linkStudentAccount("s1", "u9")).rejects.toThrow("ya está vinculada");
  });

  it("refuses to link accounts that are not students", async () => {
    prismaMock.user.findUnique
      .mockResolvedValueOnce(loginAs("ADMIN") as never)
      .mockResolvedValueOnce({ role: "TEACHER", student: null } as never);
    prismaMock.student.findUnique.mockResolvedValue({ userId: null } as never);

    await expect(linkStudentAccount("s1", "t1")).rejects.toThrow("no es de un alumno");
  });

  it("only lets a teacher touch students from their own groups", async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce(loginAs("TEACHER", { id: "t1" }) as never);
    prismaMock.enrollment.count.mockResolvedValue(0);

    await expect(linkStudentAccount("s1", "u9")).rejects.toThrow("tus propios grupos");
  });
});
