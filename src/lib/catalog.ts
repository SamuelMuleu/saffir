import type { Category } from '../data/collections';

export interface ManifestPhoto {
  url: string;
  pathname: string;
  uploadedAt: string;
}

/** Espelha api/_lib/manifest.ts: mapa de slug de categoria -> fotos enviadas pelo painel. */
export type Manifest = Partial<Record<string, ManifestPhoto[]>>;

export const EMPTY_MANIFEST: Manifest = {};

/**
 * Uma categoria mostra suas fotos "seed" (fixas no código, como hoje) seguidas das
 * fotos enviadas pelo dono da loja pelo painel de admin. Fotos novas sempre entram
 * no fim da lista.
 */
export function mergeCategoryPhotos(category: Category, manifest: Manifest): string[] {
  const dynamicPhotos = manifest[category.slug] ?? [];
  return [...category.photos, ...dynamicPhotos.map((photo) => photo.url)];
}

export function countCategoryPhotos(category: Category, manifest: Manifest): number {
  return category.photos.length + (manifest[category.slug]?.length ?? 0);
}
