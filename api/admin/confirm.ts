import { isCategorySlug } from '../_lib/categories.js';
import { writeManifest, type ManifestPhoto } from '../_lib/manifest.js';
import { isAuthenticated, unauthorizedResponse } from '../_lib/session.js';

interface ConfirmBody {
  url?: unknown;
  pathname?: unknown;
}

/** Chamado pelo navegador logo depois que upload() (client-side) termina, pra registrar
 *  a foto no manifest. Ver api/admin/upload.ts para o porquê de não usar onUploadCompleted. */
export async function POST(request: Request): Promise<Response> {
  if (!isAuthenticated(request)) {
    return unauthorizedResponse();
  }

  let body: ConfirmBody;
  try {
    body = (await request.json()) as ConfirmBody;
  } catch {
    return new Response(JSON.stringify({ error: 'Corpo da requisição inválido.' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    });
  }

  const { url, pathname } = body;
  if (typeof url !== 'string' || typeof pathname !== 'string') {
    return new Response(JSON.stringify({ error: 'url e pathname são obrigatórios.' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    });
  }

  const [folder, category] = pathname.split('/');
  if (folder !== 'catalog' || !category || !isCategorySlug(category)) {
    return new Response(JSON.stringify({ error: `Caminho inválido: "${pathname}".` }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    });
  }

  const photo: ManifestPhoto = { url, pathname, uploadedAt: new Date().toISOString() };

  const manifest = await writeManifest((current) => ({
    ...current,
    [category]: [...(current[category] ?? []), photo],
  }));

  return new Response(JSON.stringify({ ok: true, photos: manifest[category] ?? [] }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}
