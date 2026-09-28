import { SkeletonPage, SkeletonCards, SkeletonHeader } from "@/components/skeletons";

export default function ContenidoLoading() {
  return (
    <SkeletonPage>
      <SkeletonHeader />
      <SkeletonCards count={9} height="h-44" />
    </SkeletonPage>
  );
}
