import { DeleteButton } from "@/components/DeleteButton";
import { deleteMatricula } from "@/lib/actions/matriculas";

export function MatriculaRow({
  matricula,
  usedBy,
}: {
  matricula: { id: string; code: string; usedByUserId: string | null };
  usedBy?: { name: string; email: string };
}) {
  const isUsed = !!matricula.usedByUserId;

  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div>
        <p className="font-mono font-semibold text-slate-800">{matricula.code}</p>
        {isUsed ? (
          <p className="mt-0.5 text-xs text-slate-500">
            Usada por {usedBy ? `${usedBy.name} (${usedBy.email})` : "un profesor"}
          </p>
        ) : (
          <p className="mt-0.5 text-xs font-medium text-emerald-600">Disponible</p>
        )}
      </div>
      {!isUsed && (
        <DeleteButton
          action={deleteMatricula.bind(null, matricula.id)}
          confirmMessage={`¿Eliminar la matricula ${matricula.code}? Esta accion no se puede deshacer.`}
        />
      )}
    </div>
  );
}
