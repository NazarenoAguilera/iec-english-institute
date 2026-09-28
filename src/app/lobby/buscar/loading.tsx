import { SkeletonPage, SkeletonHeader, SkeletonList } from "@/components/skeletons";

export default function BuscarLoading() {
  return (
    <SkeletonPage>
      <SkeletonHeader />
      <SkeletonList rows={6} />
    </SkeletonPage>
  );
}
