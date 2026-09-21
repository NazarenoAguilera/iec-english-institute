import { beforeEach, describe, expect, it, vi } from "vitest";
import bcrypt from "bcryptjs";
import type { DeepMockProxy } from "vitest-mock-extended";
import type { PrismaClient } from "@prisma/client";

vi.mock("@/lib/prisma");
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/auth", () => ({ auth: vi.fn(), signOut: vi.fn() }));

import { prisma } from "@/lib/prisma";
import { auth, signOut } from "@/auth";
import { changeEmail, changePassword, updateProfile } from "@/lib/actions/profile";

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;
const authMock = vi.mocked(auth as unknown as () => Promise<unknown>);

const PASSWORD = "clave-actual-123";
let passwordHash: string;

function account(overrides: Record<string, unknown> = {}) {
  return {
    id: "u1",
    email: "ana@example.com",
    name: "Ana Perez",
    passwordHash,
    failedLoginAttempts: 0,
    lockedUntil: null,
    ...overrides,
  };
}

beforeEach(async () => {
  vi.clearAllMocks();
  passwordHash ??= await bcrypt.hash(PASSWORD, 4);
  authMock.mockResolvedValue({ user: { id: "u1", role: "STUDENT" } } as never);
  prismaMock.user.findUnique.mockResolvedValue(account() as never);
  prismaMock.user.update.mockResolvedValue({} as never);
  prismaMock.$transaction.mockResolvedValue([] as never);
});

describe("updateProfile", () => {
  it("requires a session", async () => {
    authMock.mockResolvedValue(null);
    await expect(updateProfile({ firstName: "A", lastName: "B" })).rejects.toThrow("iniciar sesion");
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it("saves trimmed names and rebuilds the full name", async () => {
    await updateProfile({ firstName: "  Ana María ", lastName: " Pérez " });
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { firstName: "Ana María", lastName: "Pérez", name: "Ana María Pérez" },
    });
  });

  it("rejects empty names", async () => {
    await expect(updateProfile({ firstName: "  ", lastName: "Pérez" })).rejects.toThrow("nombre es obligatorio");
    await expect(updateProfile({ firstName: "Ana", lastName: "" })).rejects.toThrow("apellido es obligatorio");
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });
});

describe("changeEmail", () => {
  it("changes the email when the password is right and the email is free", async () => {
    prismaMock.user.findFirst.mockResolvedValue(null);
    await changeEmail({ email: " Nuevo@Example.com ", currentPassword: PASSWORD });
    expect(prismaMock.user.update).toHaveBeenCalledWith({ where: { id: "u1" }, data: { email: "Nuevo@Example.com" } });
  });

  it("rejects a wrong password and counts the attempt", async () => {
    await expect(changeEmail({ email: "otro@example.com", currentPassword: "mala" })).rejects.toThrow("contraseña actual no es correcta");
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { failedLoginAttempts: 1, lockedUntil: null },
    });
    expect(prismaMock.user.findFirst).not.toHaveBeenCalled();
  });

  it("locks the account after too many wrong passwords, like the sign in does", async () => {
    prismaMock.user.findUnique.mockResolvedValue(account({ failedLoginAttempts: 4 }) as never);
    await expect(changeEmail({ email: "otro@example.com", currentPassword: "mala" })).rejects.toThrow("demasiados intentos");
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { failedLoginAttempts: 0, lockedUntil: expect.any(Date) },
    });
  });

  it("refuses while the account is locked, even with the right password", async () => {
    prismaMock.user.findUnique.mockResolvedValue(account({ lockedUntil: new Date(Date.now() + 60_000) }) as never);
    await expect(changeEmail({ email: "otro@example.com", currentPassword: PASSWORD })).rejects.toThrow("demasiados intentos");
  });

  it("rejects an invalid email, the same email, and an email used by someone else", async () => {
    await expect(changeEmail({ email: "no-es-email", currentPassword: PASSWORD })).rejects.toThrow("no parece válido");
    await expect(changeEmail({ email: "ANA@example.com", currentPassword: PASSWORD })).rejects.toThrow("ya es tu email");

    prismaMock.user.findFirst.mockResolvedValue({ id: "u2" } as never);
    await expect(changeEmail({ email: "ocupado@example.com", currentPassword: PASSWORD })).rejects.toThrow("Ya existe una cuenta");
    expect(prismaMock.user.update).not.toHaveBeenCalledWith({ where: { id: "u1" }, data: { email: "ocupado@example.com" } });
  });
});

describe("changePassword", () => {
  it("stores a new hash, closes every session and drops pending reset links", async () => {
    await changePassword({ currentPassword: PASSWORD, newPassword: "otra-clave-456" });

    expect(prismaMock.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ sessionVersion: { increment: 1 } }) })
    );
    expect(signOut).toHaveBeenCalledWith({ redirectTo: "/login?reset=1" });

    expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
    const call = prismaMock.user.update.mock.calls.find(([args]) => (args.data as { passwordHash?: string }).passwordHash);
    const savedHash = (call?.[0].data as { passwordHash: string }).passwordHash;
    expect(await bcrypt.compare("otra-clave-456", savedHash)).toBe(true);
    expect(prismaMock.passwordResetToken.deleteMany).toHaveBeenCalledWith({ where: { userId: "u1" } });
  });

  it("checks the new password before anything else", async () => {
    await expect(changePassword({ currentPassword: PASSWORD, newPassword: "corta" })).rejects.toThrow("al menos 8");
    await expect(changePassword({ currentPassword: PASSWORD, newPassword: "x".repeat(73) })).rejects.toThrow("hasta 72");
  });

  it("rejects a wrong current password and a new password equal to the current one", async () => {
    await expect(changePassword({ currentPassword: "mala", newPassword: "otra-clave-456" })).rejects.toThrow("no es correcta");
    await expect(changePassword({ currentPassword: PASSWORD, newPassword: PASSWORD })).rejects.toThrow("distinta");
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
  });

  it("explains what to do when the account has no password", async () => {
    prismaMock.user.findUnique.mockResolvedValue(account({ passwordHash: null }) as never);
    await expect(changePassword({ currentPassword: "x", newPassword: "otra-clave-456" })).rejects.toThrow("no tiene contraseña");
  });
});
