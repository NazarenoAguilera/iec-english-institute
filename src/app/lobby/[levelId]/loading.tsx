import { SkeletonPage, SkeletonCards, SkeletonHeader } from "@/components/skeletons";

export default function ContenidoNivelLoading() {
  return (
    <SkeletonPage>
      <SkeletonHeader withActions />
      <SkeletonCards count={6} height="h-32" columns="sm:grid-cols-2" />
    </SkeletonPage>
  );
}
