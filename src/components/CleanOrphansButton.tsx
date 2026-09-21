"use client";

import { deleteStudentsWithoutGroup } from "@/lib/actions/students";
import { DeleteButton } from "@/components/DeleteButton";
import { buttonClass } from "@/components/ui";

export function CleanOrphansButton({ count }: { count: number }) {
  return (
    <DeleteButton
      label={`Eliminar ${count === 1 ? "este alumno" : `estos ${count} alumnos`}`}
      className={buttonClass("secondary", "sm")}
      action={async () => {
        await deleteStudentsWithoutGroup();
      }}
      confirmMessage={`¿Eliminar definitivamente a los ${count} alumnos que no están en ningún grupo? Se borran también sus faltas y notas. Sus cuentas, si tienen, no se eliminan. Esta acción no se puede deshacer.`}
    />
  );
}
