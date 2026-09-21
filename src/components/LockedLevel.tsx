import Link from "next/link";
import { EmptyState, buttonClass } from "@/components/ui";

export function LockedLevel({ levelName }: { levelName: string }) {
  return (
    <div className="mx-auto max-w-xl py-10">
      <EmptyState
        icon="lock"
        title={`${levelName} es contenido de otro curso`}
        description="Podés ver que existe, pero solo accedés al contenido completo de los cursos en los que estás inscripto/a. Si creés que es un error, hablá con tu profesor/a."
        action={
          <Link href="/lobby/contenido" className={buttonClass()}>
            Volver al contenido
          </Link>
        }
      />
    </div>
  );
}
