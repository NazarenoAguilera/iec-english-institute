import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { isStaff } from "@/lib/permissions";
import { studentsGuide } from "@/content/guides/students";
import { GuideView } from "@/components/guide/GuideView";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = { title: "Guía del alumno · IEC English Institute" };

export default async function StudentGuidePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <>
      {isStaff(user) && (
        <Link
          href="/lobby/ayuda"
          className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-slate-500 transition hover:text-sky-700"
        >
          <Icon name="chevronLeft" className="h-4 w-4" />
          Volver a Ayuda
        </Link>
      )}
      <div className="mb-8 overflow-hidden rounded-3xl bg-gradient-to-br from-sky-600 to-blue-800 p-6 text-white shadow-sm sm:p-8">
        <p className="text-sm font-medium text-sky-100">Ayuda</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{studentsGuide.title}</h1>
        <p className="mt-2 max-w-xl text-sm text-sky-100">{studentsGuide.subtitle}</p>
      </div>
      <GuideView guide={studentsGuide} variant="friendly" />
    </>
  );
}
