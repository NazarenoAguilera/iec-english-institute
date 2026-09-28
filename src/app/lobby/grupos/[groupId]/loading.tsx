import { SkeletonPage, SkeletonHeader, SkeletonTable, SkeletonTabs } from "@/components/skeletons";

export default function GrupoLoading() {
  return (
    <SkeletonPage>
      <SkeletonHeader withActions />
      <SkeletonTabs />
      <SkeletonTable rows={8} />
    </SkeletonPage>
  );
}
