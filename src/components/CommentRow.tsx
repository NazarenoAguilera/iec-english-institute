import { DeleteButton } from "@/components/DeleteButton";
import { deleteComment } from "@/lib/actions/content";

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function CommentRow({
  levelId,
  courseId,
  classId,
  isTeacher,
  comment,
}: {
  levelId: string;
  courseId: string;
  classId: string;
  isTeacher: boolean;
  comment: {
    id: string;
    body: string;
    author: { name: string; role: string };
  };
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-surface p-3 shadow-sm">
      <div className="flex gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-accent-strong">
          {initials(comment.author.name)}
        </span>
        <div>
          <p className="text-xs font-medium text-slate-500">
            {comment.author.name}{" "}
            <span className="font-normal text-slate-400">
              ({comment.author.role === "TEACHER" ? "profesor" : "alumno"})
            </span>
          </p>
          <p className="mt-0.5 text-sm text-slate-700">{comment.body}</p>
        </div>
      </div>
      {isTeacher && (
        <DeleteButton
          action={deleteComment.bind(null, levelId, courseId, classId, comment.id)}
          confirmMessage="¿Eliminar este comentario? Esta acción no se puede deshacer."
        />
      )}
    </div>
  );
}
