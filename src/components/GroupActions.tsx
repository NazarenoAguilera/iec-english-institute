"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { deleteGroup } from "@/lib/actions/groups";
import { GroupForm } from "@/components/GroupForm";
import { DeleteButton } from "@/components/DeleteButton";
import { Icon } from "@/components/Icon";
import { Card, buttonClass } from "@/components/ui";

export function GroupActions({
  groupId,
  groupName,
  levels,
  teachers,
  initial,
  canDelete,
}: {
  groupId: string;
  groupName: string;
  levels: { id: string; name: string }[];
  teachers: { id: string; name: string }[] | null;
  initial: {
    name: string;
    levelId: string;
    weekdays: number[];
    startTime: string;
    room: string;
    teacherId: string;
  };
  canDelete: boolean;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setEditing((v) => !v)} className={buttonClass("secondary")}>
          <Icon name="edit" className="h-4 w-4" />
          {editing ? "Cerrar edición" : "Editar grupo"}
        </button>
        {canDelete && (
          <DeleteButton
            label="Eliminar grupo"
            className={buttonClass("secondary")}
            action={async () => {
              await deleteGroup(groupId);
              router.push("/lobby/grupos");
            }}
            confirmMessage={`¿Eliminar el grupo "${groupName}"? Se borran también su lista de alumnos y todo lo cargado en él. Esta acción no se puede deshacer.`}
          />
        )}
      </div>

      {editing && (
        <Card className="mt-4 basis-full">
          <GroupForm
            levels={levels}
            teachers={teachers}
            groupId={groupId}
            initial={initial}
            onDone={() => setEditing(false)}
          />
        </Card>
      )}
    </>
  );
}
