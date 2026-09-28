import { SkeletonPage, SkeletonCards, SkeletonHeader } from "@/components/skeletons";

export default function GruposLoading() {
  return (
    <SkeletonPage>
      <SkeletonHeader withActions />
      <SkeletonCards count={6} height="h-48" columns="sm:grid-cols-2 xl:grid-cols-3" />
    </SkeletonPage>
  );
}
