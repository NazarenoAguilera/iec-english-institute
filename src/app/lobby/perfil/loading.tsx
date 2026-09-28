import { SkeletonPage, SkeletonForm, SkeletonHeader } from "@/components/skeletons";

export default function PerfilLoading() {
  return (
    <SkeletonPage>
      <SkeletonHeader />
      <SkeletonForm cards={3} fields={2} />
    </SkeletonPage>
  );
}
