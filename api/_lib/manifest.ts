import { BlobNotFoundError, BlobPreconditionFailedError, head, put } from '@vercel/blob';
import type { CategorySlug } from './categories.js';

export const MANIFEST_PATHNAME = 'catalog/manifest.json';
const MANIFEST_MAX_AGE_SECONDS = 60; // mínimo permitido pelo Blob; mantém o catálogo "quase em tempo real"
const MAX_WRITE_ATTEMPTS = 3;

export interface ManifestPhoto {
  url: string;
  pathname: string;
  uploadedAt: string;
}

export type Manifest = Partial<Record<CategorySlug, ManifestPhoto[]>>;

interface ManifestRead {
  manifest: Manifest;
  etag: string | null;
}

async function fetchManifest(): Promise<ManifestRead> {
  try {
    const meta = await head(MANIFEST_PATHNAME);
    const response = await fetch(meta.url, { cache: 'no-store' });
    if (!response.ok) {
      return { manifest: {}, etag: meta.etag };
    }
    const manifest = (await response.json()) as Manifest;
    return { manifest, etag: meta.etag };
  } catch (error) {
    if (error instanceof BlobNotFoundError) {
      // Ainda não existe nenhuma foto enviada pelo painel — catálogo vazio é o estado normal.
      return { manifest: {}, etag: null };
    }
    throw error;
  }
}

/** Leitura pública do manifest (usada pelo endpoint /api/manifest e pelo painel admin). */
export async function readManifest(): Promise<Manifest> {
  const { manifest } = await fetchManifest();
  return manifest;
}

/**
 * Aplica `mutate` sobre o manifest atual e salva, com controle otimista de concorrência
 * (ifMatch no ETag). Se outra escrita aconteceu no meio do caminho, relê e tenta de novo —
 * suficiente para um catálogo pequeno com um editor por vez.
 */
export async function writeManifest(mutate: (current: Manifest) => Manifest): Promise<Manifest> {
  for (let attempt = 1; attempt <= MAX_WRITE_ATTEMPTS; attempt++) {
    const { manifest, etag } = await fetchManifest();
    const next = mutate(manifest);

    try {
      await put(MANIFEST_PATHNAME, JSON.stringify(next), {
        access: 'public',
        contentType: 'application/json',
        cacheControlMaxAge: MANIFEST_MAX_AGE_SECONDS,
        allowOverwrite: true,
        ...(etag ? { ifMatch: etag } : {}),
      });
      return next;
    } catch (error) {
      const isLastAttempt = attempt === MAX_WRITE_ATTEMPTS;
      if (error instanceof BlobPreconditionFailedError && !isLastAttempt) {
        continue; // alguém escreveu entre a leitura e a escrita — tenta de novo
      }
      throw error;
    }
  }

  throw new Error('Não foi possível salvar o catálogo depois de várias tentativas.');
}
