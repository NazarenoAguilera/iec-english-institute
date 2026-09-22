import { describe, expect, it, beforeEach, vi } from "vitest";
import type { DeepMockProxy } from "vitest-mock-extended";
import type { PrismaClient } from "@prisma/client";

vi.mock("@/lib/prisma");

import { prisma } from "@/lib/prisma";
import { registerUser } from "@/lib/actions/register";

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;

function studentFormData(overrides: Record<string, string> = {}) {
  const data = new FormData();
  data.set("firstName", overrides.firstName ?? "Alumno");
  data.set("lastName", overrides.lastName ?? "Test");
  data.set("email", overrides.email ?? "alumno@test.com");
  data.set("password", overrides.password ?? "password123");
  data.set("role", "STUDENT");
  data.set("acceptPrivacy", overrides.acceptPrivacy ?? "on");
  return data;
}

function teacherFormData(overrides: Record<string, string> = {}) {
  const data = new FormData();
  data.set("firstName", overrides.firstName ?? "Profesor");
  data.set("lastName", overrides.lastName ?? "Test");
  data.set("email", overrides.email ?? "profesor@test.com");
  data.set("password", overrides.password ?? "password123");
  data.set("role", "TEACHER");
  data.set("matricula", overrides.matricula ?? "PROF-0001");
  data.set("acceptPrivacy", overrides.acceptPrivacy ?? "on");
  return data;
}

describe("registerUser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects registration when the privacy policy checkbox is not accepted", async () => {
    const data = studentFormData();
    data.delete("acceptPrivacy");

    const result = await registerUser(data);

    expect(result).toEqual({ success: false, error: "Tenes que aceptar la politica de privacidad" });
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it("creates a student when the email is not taken", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.create.mockResolvedValue({
      id: "u1",
      email: "alumno@test.com",
      name: "Alumno Test",
      role: "STUDENT",
    } as never);

    const result = await registerUser(studentFormData());

    expect(result).toEqual({ success: true });
    expect(prismaMock.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: "alumno@test.com",
          role: "STUDENT",
          name: "Alumno Test",
          firstName: "Alumno",
          lastName: "Test",
        }),
      })
    );
  });

  it("rejects a student signup when the email is already registered", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: "existing" } as never);

    const result = await registerUser(studentFormData());

    expect(result).toEqual({ success: false, error: "Ya existe una cuenta con ese email" });
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it("rejects a teacher signup with an unknown matricula", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.validMatricula.findUnique.mockResolvedValue(null);

    const result = await registerUser(teacherFormData());

    expect(result).toEqual({ success: false, error: "Numero de matricula no reconocido" });
  });

  it("finds the matricula even if it is typed in lowercase, with spaces or with I instead of 1", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.validMatricula.findUnique.mockResolvedValue({
      id: "m1",
      code: "PROF-7K2QM9X1",
      usedByUserId: null,
      role: "TEACHER",
    } as never);
    prismaMock.$transaction.mockImplementation((cb) =>
      (cb as (tx: typeof prismaMock) => unknown)(prismaMock) as never
    );
    prismaMock.user.create.mockResolvedValue({ id: "t1" } as never);
    prismaMock.validMatricula.updateMany.mockResolvedValue({ count: 1 });

    const result = await registerUser(teacherFormData({ matricula: "  prof-7k2q-m9xI " }));

    expect(result).toEqual({ success: true });
    expect(prismaMock.validMatricula.findUnique).toHaveBeenCalledWith({
      where: { code: "PROF-7K2QM9X1" },
    });
    expect(prismaMock.user.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ matriculaUsed: "PROF-7K2QM9X1" }) })
    );
  });

  it("rejects a teacher signup when the matricula was already used", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.validMatricula.findUnique.mockResolvedValue({
      id: "m1",
      code: "PROF-0001",
      usedByUserId: "someone-else",
    } as never);

    const result = await registerUser(teacherFormData());

    expect(result).toEqual({
      success: false,
      error: "Esa matricula ya fue utilizada para registrar una cuenta",
    });
  });

  it("creates a teacher and claims the matricula in a transaction", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.validMatricula.findUnique.mockResolvedValue({
      id: "m1",
      code: "PROF-0001",
      usedByUserId: null,
      role: "TEACHER",
    } as never);
    prismaMock.$transaction.mockImplementation((cb) =>
      (cb as (tx: typeof prismaMock) => unknown)(prismaMock) as never
    );
    prismaMock.user.create.mockResolvedValue({ id: "t1" } as never);
    prismaMock.validMatricula.updateMany.mockResolvedValue({ count: 1 });

    const result = await registerUser(teacherFormData());

    expect(result).toEqual({ success: true });
    expect(prismaMock.user.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ role: "TEACHER" }) })
    );
    expect(prismaMock.validMatricula.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { code: "PROF-0001", usedByUserId: null } })
    );
  });

  it("reports a friendly error if the matricula gets claimed concurrently", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.validMatricula.findUnique.mockResolvedValue({
      id: "m1",
      code: "PROF-0001",
      usedByUserId: null,
    } as never);
    prismaMock.$transaction.mockImplementation((cb) =>
      (cb as (tx: typeof prismaMock) => unknown)(prismaMock) as never
    );
    prismaMock.user.create.mockResolvedValue({ id: "t1" } as never);
    prismaMock.validMatricula.updateMany.mockResolvedValue({ count: 0 });

    const result = await registerUser(teacherFormData());

    expect(result).toEqual({
      success: false,
      error: "Esa matricula ya fue utilizada para registrar una cuenta",
    });
  });

  it("creates an administrator when the matricula was issued for admins", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.validMatricula.findUnique.mockResolvedValue({
      id: "m2",
      code: "ADM-0001",
      usedByUserId: null,
      role: "ADMIN",
    } as never);
    prismaMock.$transaction.mockImplementation((cb) =>
      (cb as (tx: typeof prismaMock) => unknown)(prismaMock) as never
    );
    prismaMock.user.create.mockResolvedValue({ id: "a1" } as never);
    prismaMock.validMatricula.updateMany.mockResolvedValue({ count: 1 });

    const result = await registerUser(teacherFormData({ matricula: "ADM-0001" }));

    expect(result).toEqual({ success: true });
    expect(prismaMock.user.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ role: "ADMIN" }) })
    );
  });

  it("requires both first name and last name", async () => {
    const data = studentFormData({ lastName: "" });

    const result = await registerUser(data);

    expect(result).toEqual({ success: false, error: "El apellido es obligatorio" });
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });
});
