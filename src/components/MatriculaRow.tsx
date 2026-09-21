import { DeleteButton } from "@/components/DeleteButton";
import { Badge, Card } from "@/components/ui";
import { deleteMatricula } from "@/lib/actions/matriculas";

export function MatriculaRow({
  matricula,
  usedBy,
}: {
  matricula: { id: string; code: string; usedByUserId: string | null; role: "TEACHER" | "STUDENT" | "ADMIN" };
  usedBy?: { name: string; email: string };
}) {
  const isUsed = !!matricula.usedByUserId;

  return (
    <Card className="flex items-center justify-between gap-4 !p-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-mono font-semibold text-slate-800">{matricula.code}</p>
          <Badge tone={matricula.role === "ADMIN" ? "indigo" : "sky"}>
            {matricula.role === "ADMIN" ? "Administrador/a" : "Profesor/a"}
          </Badge>
        </div>
        {isUsed ? (
          <p className="mt-1 text-xs text-slate-500">
            Usada por {usedBy ? `${usedBy.name} (${usedBy.email})` : "una cuenta"}
          </p>
        ) : (
          <p className="mt-1 text-xs font-medium text-emerald-600">Disponible</p>
        )}
      </div>
      {!isUsed && (
        <DeleteButton
          action={deleteMatricula.bind(null, matricula.id)}
          confirmMessage={`¿Eliminar la matrícula ${matricula.code}? Esta acción no se puede deshacer.`}
        />
      )}
    </Card>
  );
}
