import { SkeletonPage, SkeletonCards, SkeletonHeader } from "@/components/skeletons";

export default function AyudaLoading() {
  return (
    <SkeletonPage>
      <SkeletonHeader />
      <SkeletonCards count={2} height="h-40" columns="sm:grid-cols-2" />
    </SkeletonPage>
  );
}
