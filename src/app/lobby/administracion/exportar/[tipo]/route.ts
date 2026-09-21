import { getCurrentUser } from "@/lib/session";
import { isAdmin } from "@/lib/permissions";
import { currentYear } from "@/lib/access";
import { loadAttendanceExport, loadGradesExport } from "@/lib/export/loaders";
import { XLSX_CONTENT_TYPE, attendanceWorkbook, exportFileName, gradesWorkbook } from "@/lib/export/workbook";

/** Copia de respaldo: la asistencia o las notas de todos los grupos de un año, una hoja por grupo. */
export async function GET(request: Request, { params }: { params: Promise<{ tipo: string }> }) {
  const { tipo } = await params;
  if (tipo !== "asistencia" && tipo !== "notas") return new Response("No encontrado", { status: 404 });

  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) return new Response("No autorizado", { status: 403 });

  const requested = Number(new URL(request.url).searchParams.get("anio"));
  const year = Number.isInteger(requested) && requested >= 2000 && requested <= 2100 ? requested : currentYear();

  const body =
    tipo === "asistencia"
      ? await attendanceWorkbook(await loadAttendanceExport({ year }))
      : await gradesWorkbook(await loadGradesExport({ year }));

  return new Response(body as BodyInit, {
    headers: {
      "Content-Type": XLSX_CONTENT_TYPE,
      "Content-Disposition": `attachment; filename="${exportFileName(tipo, "todos-los-grupos", year)}"`,
      "Cache-Control": "no-store",
    },
  });
}
