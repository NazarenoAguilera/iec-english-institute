import { EnrollmentStatus, Prisma, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { todayArgentina } from "@/lib/dates";
import { notifyUsers } from "@/lib/notify";
import { dueFeeNotices, renderTemplate, TEMPLATE_INFO, type TemplateKey } from "@/lib/notices";

/** Cuentas de alumnos que reciben los avisos de pago: todas, salvo quienes dejaron todos sus cursos del año. */
export async function feeRecipientIds(year: number): Promise<string[]> {
  const [accounts, droppedOnly] = await Promise.all([
    prisma.user.findMany({ where: { role: Role.STUDENT }, select: { id: true } }),
    prisma.student.findMany({
      where: {
        userId: { not: null },
        enrollments: { some: { group: { year } } },
        NOT: { enrollments: { some: { status: EnrollmentStatus.ACTIVE, group: { year } } } },
      },
      select: { userId: true },
    }),
  ]);

  const excluded = new Set(droppedOnly.flatMap((s) => (s.userId ? [s.userId] : [])));
  return accounts.map((a) => a.id).filter((id) => !excluded.has(id));
}

export async function templateBody(key: TemplateKey): Promise<string> {
  const saved = await prisma.messageTemplate.findUnique({ where: { key } });
  return saved?.body ?? TEMPLATE_INFO[key].defaultBody;
}

/**
 * Manda los recordatorios de cuota y de derecho de examen que correspondan hoy
 * (solo avisos dentro de la plataforma). Cada aviso se registra por mes para que
 * una corrida repetida no lo duplique. Devuelve cuántos avisos distintos envió.
 */
export async function sendFeeReminders(now: Date): Promise<number> {
  const today = todayArgentina(now);
  const due = dueFeeNotices(today);
  if (due.length === 0) return 0;

  let sent = 0;
  for (const notice of due) {
    try {
      await prisma.noticeLog.create({ data: { key: notice.logKey } });
    } catch (err) {
      // Ya se envió este mes.
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") continue;
      throw err;
    }

    try {
      const [recipients, body] = await Promise.all([
        feeRecipientIds(today.getUTCFullYear()),
        templateBody(notice.template),
      ]);
      await notifyUsers(recipients, notice.type, renderTemplate(body, today.getUTCMonth()), "/lobby", {
        expiresAt: notice.expiresAt,
      });
      sent += 1;
    } catch (err) {
      // Si falló el envío, se libera la marca para que el próximo día de la ventana lo reintente.
      await prisma.noticeLog.delete({ where: { key: notice.logKey } }).catch(() => {});
      throw err;
    }
  }

  return sent;
}
