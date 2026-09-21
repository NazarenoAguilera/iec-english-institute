import { describe, expect, it, beforeEach, vi } from "vitest";
import type { DeepMockProxy } from "vitest-mock-extended";
import { Prisma, type PrismaClient } from "@prisma/client";

vi.mock("@/lib/prisma");
vi.mock("@/lib/notify", () => ({ notifyRole: vi.fn(), notifyUsers: vi.fn() }));

import { prisma } from "@/lib/prisma";
import { notifyUsers } from "@/lib/notify";
import { feeRecipientIds, sendFeeReminders, templateBody } from "@/lib/jobs/feeReminders";

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;
const notifyMock = vi.mocked(notifyUsers);

// 12:00 en Argentina son las 15:00 UTC.
const at = (iso: string) => new Date(`${iso}T15:00:00Z`);

function duplicateKeyError() {
  return new Prisma.PrismaClientKnownRequestError("Unique constraint", { code: "P2002", clientVersion: "test" });
}

describe("feeRecipientIds", () => {
  it("includes every student account except those who left all their courses", async () => {
    prismaMock.user.findMany.mockResolvedValue([{ id: "a" }, { id: "b" }, { id: "c" }] as never);
    prismaMock.student.findMany.mockResolvedValue([{ userId: "b" }, { userId: null }] as never);

    expect(await feeRecipientIds(2026)).toEqual(["a", "c"]);
  });

  it("only excludes students who are dropped from every enrollment of the year", async () => {
    prismaMock.user.findMany.mockResolvedValue([] as never);
    prismaMock.student.findMany.mockResolvedValue([] as never);

    await feeRecipientIds(2026);

    expect(prismaMock.student.findMany).toHaveBeenCalledWith({
      where: {
        userId: { not: null },
        enrollments: { some: { group: { year: 2026 } } },
        NOT: { enrollments: { some: { status: "ACTIVE", group: { year: 2026 } } } },
      },
      select: { userId: true },
    });
  });
});

describe("templateBody", () => {
  it("uses the saved text when the admin customized it", async () => {
    prismaMock.messageTemplate.findUnique.mockResolvedValue({ key: "FEE_FIRST", body: "Texto propio" } as never);
    expect(await templateBody("FEE_FIRST")).toBe("Texto propio");
  });

  it("falls back to the original text", async () => {
    prismaMock.messageTemplate.findUnique.mockResolvedValue(null);
    expect(await templateBody("FEE_FIRST")).toContain("cuota");
  });
});

describe("sendFeeReminders", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.noticeLog.create.mockResolvedValue({} as never);
    prismaMock.noticeLog.delete.mockResolvedValue({} as never);
    prismaMock.user.findMany.mockResolvedValue([{ id: "u1" }, { id: "u2" }] as never);
    prismaMock.student.findMany.mockResolvedValue([] as never);
    prismaMock.messageTemplate.findUnique.mockResolvedValue(null);
  });

  it("does nothing on days without notices", async () => {
    expect(await sendFeeReminders(at("2026-10-15"))).toBe(0);
    expect(prismaMock.noticeLog.create).not.toHaveBeenCalled();
    expect(notifyMock).not.toHaveBeenCalled();
  });

  it("does nothing in the summer break months", async () => {
    expect(await sendFeeReminders(at("2026-01-01"))).toBe(0);
  });

  it("sends the fee notice and the final exam notice on October 1st, with the month filled in", async () => {
    const sent = await sendFeeReminders(at("2026-10-01"));

    expect(sent).toBe(2);
    expect(notifyMock).toHaveBeenCalledWith(
      ["u1", "u2"],
      "FEE_REMINDER",
      expect.stringContaining("cuota de octubre"),
      "/lobby",
      { expiresAt: new Date("2026-10-11T03:00:00Z") }
    );
    expect(notifyMock).toHaveBeenCalledWith(
      ["u1", "u2"],
      "EXAM_FEE_REMINDER",
      expect.stringContaining("derecho de examen final"),
      "/lobby",
      { expiresAt: expect.any(Date) }
    );
  });

  it("sends the reminder on the 7th", async () => {
    expect(await sendFeeReminders(at("2026-10-07"))).toBe(1);
    expect(prismaMock.noticeLog.create).toHaveBeenCalledWith({ data: { key: "fee2-2026-10" } });
  });

  it("uses the text the admin wrote", async () => {
    prismaMock.messageTemplate.findUnique.mockResolvedValue({ body: "Pagá la cuota de {mes}, por favor." } as never);

    await sendFeeReminders(at("2026-04-07"));

    expect(notifyMock).toHaveBeenCalledWith(
      ["u1", "u2"],
      "FEE_REMINDER",
      "Pagá la cuota de abril, por favor.",
      "/lobby",
      expect.anything()
    );
  });

  it("never sends the same notice twice in a month", async () => {
    prismaMock.noticeLog.create.mockRejectedValue(duplicateKeyError());

    expect(await sendFeeReminders(at("2026-10-07"))).toBe(0);
    expect(notifyMock).not.toHaveBeenCalled();
  });

  it("releases the mark if sending fails so it can retry the next day", async () => {
    notifyMock.mockRejectedValueOnce(new Error("db down"));

    await expect(sendFeeReminders(at("2026-10-07"))).rejects.toThrow("db down");
    expect(prismaMock.noticeLog.delete).toHaveBeenCalledWith({ where: { key: "fee2-2026-10" } });
  });

  it("uses the Argentine date, not the UTC one", async () => {
    // 02:00 UTC del 1 de octubre todavía es 30 de septiembre en Argentina.
    expect(await sendFeeReminders(new Date("2026-10-01T02:00:00Z"))).toBe(0);
  });
});
