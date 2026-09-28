import { SkeletonPage, SkeletonHeader, SkeletonTable } from "@/components/skeletons";

export default function AlumnosLoading() {
  return (
    <SkeletonPage>
      <SkeletonHeader />
      <SkeletonTable rows={10} />
    </SkeletonPage>
  );
}
