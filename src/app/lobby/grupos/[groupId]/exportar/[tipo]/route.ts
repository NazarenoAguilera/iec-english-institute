import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { isAdmin, isStaff } from "@/lib/permissions";
import { loadAttendanceExport, loadGradesExport } from "@/lib/export/loaders";
import { XLSX_CONTENT_TYPE, attendanceWorkbook, exportFileName, gradesWorkbook } from "@/lib/export/workbook";

/** Descarga la planilla de asistencia o de notas de un grupo, en Excel. */
export async function GET(_request: Request, { params }: { params: Promise<{ groupId: string; tipo: string }> }) {
  const { groupId, tipo } = await params;
  if (tipo !== "asistencia" && tipo !== "notas") return new Response("No encontrado", { status: 404 });

  const user = await getCurrentUser();
  if (!user || !isStaff(user)) return new Response("No autorizado", { status: 403 });

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    select: { id: true, name: true, year: true, teacherId: true },
  });
  if (!group || (!isAdmin(user) && group.teacherId !== user.id)) {
    return new Response("No encontrado", { status: 404 });
  }

  const body =
    tipo === "asistencia"
      ? await attendanceWorkbook(await loadAttendanceExport({ id: group.id }))
      : await gradesWorkbook(await loadGradesExport({ id: group.id }));

  return new Response(body as BodyInit, {
    headers: {
      "Content-Type": XLSX_CONTENT_TYPE,
      "Content-Disposition": `attachment; filename="${exportFileName(tipo, group.name, group.year)}"`,
      "Cache-Control": "no-store",
    },
  });
}
