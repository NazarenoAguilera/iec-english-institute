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
          className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-slate-500 transition hover:text-accent-strong"
        >
          <Icon name="chevronLeft" className="h-4 w-4" />
          Volver a Ayuda
        </Link>
      )}
      <div className="mb-8 overflow-hidden rounded-3xl bg-brand-600 p-6 text-white shadow-sm sm:p-8">
        <p className="text-sm font-medium text-on-brand">Ayuda</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">{studentsGuide.title}</h1>
        <p className="mt-2 max-w-xl text-sm text-on-brand">{studentsGuide.subtitle}</p>
      </div>
      <GuideView guide={studentsGuide} variant="friendly" />
    </>
  );
}
