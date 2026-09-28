import { SkeletonPage, SkeletonHeader, SkeletonTable } from "@/components/skeletons";

export default function CuentasLoading() {
  return (
    <SkeletonPage>
      <SkeletonHeader />
      <SkeletonTable rows={8} />
    </SkeletonPage>
  );
}
