import { JEWELLERY_COLLECTIONS } from "./jewelleryCollections";

export const PUBLIC_JEWELLERY_COLLECTIONS = [
  ...JEWELLERY_COLLECTIONS,
  "Other Jewellery",
] as const;

export type PublicJewelleryCollection = (typeof PUBLIC_JEWELLERY_COLLECTIONS)[number];

export function resolveJewelleryCollection(requested: unknown): PublicJewelleryCollection | null {
  return typeof requested === "string" &&
    PUBLIC_JEWELLERY_COLLECTIONS.some((name) => name === requested)
    ? requested as PublicJewelleryCollection
    : null;
}

export function jewelleryCollectionPath(collection: PublicJewelleryCollection | null): string {
  return collection === null ? "/jewellery" : `/jewellery?collection=${encodeURIComponent(collection)}`;
}
