import { SkeletonPage, SkeletonHeader, SkeletonList } from "@/components/skeletons";

export default function CalendarioLoading() {
  return (
    <SkeletonPage>
      <SkeletonHeader withActions />
      <SkeletonList rows={6} />
    </SkeletonPage>
  );
}
