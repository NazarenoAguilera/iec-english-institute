import { describe, expect, it } from "vitest";
import { isAdmin, isStaff, isStudent, isTeacherRole, roleLabel } from "@/lib/permissions";

describe("permissions", () => {
  it("treats teachers and pure admins as staff, but not students", () => {
    expect(isStaff({ role: "TEACHER" })).toBe(true);
    expect(isStaff({ role: "ADMIN" })).toBe(true);
    expect(isStaff({ role: "STUDENT" })).toBe(false);
    expect(isStaff(null)).toBe(false);
  });

  it("grants admin powers to ADMIN accounts and to teachers flagged as admin", () => {
    expect(isAdmin({ role: "ADMIN" })).toBe(true);
    expect(isAdmin({ role: "TEACHER", isAdmin: true })).toBe(true);
    expect(isAdmin({ role: "TEACHER", isAdmin: false })).toBe(false);
    expect(isAdmin({ role: "STUDENT", isAdmin: false })).toBe(false);
  });

  it("only teacher accounts can teach groups", () => {
    expect(isTeacherRole({ role: "TEACHER" })).toBe(true);
    expect(isTeacherRole({ role: "ADMIN" })).toBe(false);
  });

  it("identifies students", () => {
    expect(isStudent({ role: "STUDENT" })).toBe(true);
    expect(isStudent({ role: "TEACHER" })).toBe(false);
  });

  it("labels each kind of account", () => {
    expect(roleLabel({ role: "ADMIN" })).toBe("Administrador/a");
    expect(roleLabel({ role: "TEACHER", isAdmin: true })).toBe("Profesor/a · Administración");
    expect(roleLabel({ role: "TEACHER" })).toBe("Profesor/a");
    expect(roleLabel({ role: "STUDENT" })).toBe("Alumno/a");
  });
});
