import { filterTrustedUrls } from "@/lib/trusted-domains";
import { VisualResource } from "@/types/search";

export function generateFreeVisualInfo(resources: VisualResource[]): VisualResource[] {
  return filterTrustedUrls(
    resources.filter(
      (resource, index, allResources) =>
        resource.url &&
        allResources.findIndex((candidate) => candidate.url === resource.url) === index
    )
  ).slice(0, 5);
}
