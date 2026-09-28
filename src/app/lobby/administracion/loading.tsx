import { SkeletonPage, SkeletonCards, SkeletonHeader } from "@/components/skeletons";

export default function AdministracionLoading() {
  return (
    <SkeletonPage>
      <SkeletonHeader />
      <SkeletonCards count={6} height="h-28" columns="sm:grid-cols-2 lg:grid-cols-3" />
    </SkeletonPage>
  );
}
