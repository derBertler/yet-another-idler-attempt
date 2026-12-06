export interface ResourceMetadata {
  flavourText: string;
  actionFlavourText: string;
}

export type ResourceMetadataMap = Record<string, ResourceMetadata>;

export async function loadResourceMetadata(): Promise<ResourceMetadataMap> {
  const response = await fetch("/data/resources.json");
  if (!response.ok) {
    throw new Error(`Failed to load resource metadata: ${response.status}`);
  }

  return (await response.json()) as ResourceMetadataMap;
}
