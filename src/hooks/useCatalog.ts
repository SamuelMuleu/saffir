import { useEffect, useState } from 'react';
import { EMPTY_MANIFEST, type Manifest } from '../lib/catalog';

// Cache simples em nível de módulo: várias páginas/componentes usando o hook na mesma
// sessão do navegador reaproveitam a mesma requisição, em vez de buscar de novo cada vez.
let cachedManifestPromise: Promise<Manifest> | null = null;

function fetchManifest(): Promise<Manifest> {
  if (!cachedManifestPromise) {
    cachedManifestPromise = fetch('/api/manifest')
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Falha ao buscar catálogo: HTTP ${response.status}`);
        }
        return response.json() as Promise<Manifest>;
      })
      .catch((error: unknown) => {
        // Site público não pode quebrar por causa disso — cai pro catálogo só-estático
        // (as fotos já fixas em collections.ts continuam aparecendo normalmente).
        console.error('Não foi possível carregar as fotos adicionadas pelo painel:', error);
        cachedManifestPromise = null; // permite tentar de novo numa próxima montagem
        return EMPTY_MANIFEST;
      });
  }
  return cachedManifestPromise;
}

export function useCatalog(): { manifest: Manifest; loading: boolean } {
  const [manifest, setManifest] = useState<Manifest>(EMPTY_MANIFEST);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    fetchManifest().then((result) => {
      if (!cancelled) {
        setManifest(result);
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return { manifest, loading };
}
