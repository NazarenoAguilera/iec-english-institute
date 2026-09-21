import { describe, expect, it } from "vitest";
import { buildSetupSteps, setupPending, type SetupCounts } from "@/lib/setup";

const empty: SetupCounts = {
  year: 2027,
  hasAcademicYear: false,
  nonClassDays: 0,
  groups: 0,
  groupsWithoutTeacher: 0,
  activeStudents: 0,
  customTemplates: 0,
  hasContact: false,
};

const ready: SetupCounts = {
  year: 2027,
  hasAcademicYear: true,
  nonClassDays: 12,
  groups: 4,
  groupsWithoutTeacher: 0,
  activeStudents: 60,
  customTemplates: 0,
  hasContact: false,
};

describe("buildSetupSteps", () => {
  it("starts with everything pending", () => {
    const steps = buildSetupSteps(empty);
    expect(steps.filter((s) => s.done)).toHaveLength(0);
    expect(steps[0].title).toContain("2027");
    expect(setupPending(steps)).toBe(true);
  });

  it("does not count groups as done while one has no teacher", () => {
    const steps = buildSetupSteps({ ...ready, groupsWithoutTeacher: 1 });
    const groups = steps.find((s) => s.key === "groups");
    expect(groups?.done).toBe(false);
    expect(groups?.detail).toBe("1 de 4 grupos sin profesor asignado.");
    expect(setupPending(steps)).toBe(true);
  });

  it("is finished once the required steps are done, even with default notice texts", () => {
    const steps = buildSetupSteps(ready);
    const notices = steps.find((s) => s.key === "notices");
    expect(notices).toMatchObject({ done: false, optional: true });
    expect(setupPending(steps)).toBe(false);
  });

  it("uses singular wording for a single item", () => {
    const steps = buildSetupSteps({ ...ready, nonClassDays: 1, groups: 1, activeStudents: 1 });
    expect(steps.find((s) => s.key === "holidays")?.detail).toBe("1 fecha sin clases cargada.");
    expect(steps.find((s) => s.key === "groups")?.detail).toBe("1 grupo con profesor asignado.");
    expect(steps.find((s) => s.key === "students")?.detail).toBe("1 alumno activo en grupos.");
  });
});
