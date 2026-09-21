import { NotificationType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { addDays, formatDateEs } from "@/lib/dates";
import { studentUserIdsForScope } from "@/lib/audience";
import { notifyUsers } from "@/lib/notify";
import { EVENT_TYPE_LABEL, isNotifiableType } from "@/lib/events";

/** Avisa el día anterior a las fechas importantes. Devuelve cuántos eventos avisó. */
export async function sendEventReminders(today: Date): Promise<number> {
  const tomorrow = addDays(today, 1);

  const events = await prisma.calendarEvent.findMany({
    where: { date: tomorrow, reminderSentAt: null },
  });

  let sent = 0;
  for (const event of events) {
    if (!isNotifiableType(event.type)) continue;

    const recipients = await studentUserIdsForScope(event);
    await notifyUsers(
      recipients,
      NotificationType.EVENT_REMINDER,
      `Mañana · ${EVENT_TYPE_LABEL[event.type]}: ${event.title} (${formatDateEs(event.date)})`,
      `/lobby/calendario?mes=${event.date.toISOString().slice(0, 7)}`
    );
    await prisma.calendarEvent.update({ where: { id: event.id }, data: { reminderSentAt: new Date() } });
    sent += 1;
  }

  return sent;
}
