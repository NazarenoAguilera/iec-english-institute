import { Resend } from "resend";
import { env } from "@/env";

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  if (!resend) {
    console.warn(
      `[email] RESEND_API_KEY no configurada. Link de recuperacion para ${to}: ${resetUrl}`
    );
    return;
  }

  const { error } = await resend.emails.send({
    from: env.EMAIL_FROM,
    to,
    subject: "Recupera tu contraseña · IEC English Institute",
    html: `
      <p>Recibimos una solicitud para restablecer tu contraseña.</p>
      <p><a href="${resetUrl}">Hace click aca para elegir una nueva contraseña</a>. El link vence en 1 hora.</p>
      <p>Si vos no pediste esto, podes ignorar este email.</p>
    `,
  });

  if (error) {
    console.error("[email] Error enviando email de recuperacion:", error);
    throw new Error("No se pudo enviar el email de recuperacion. Intenta de nuevo.");
  }
}
