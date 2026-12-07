import { del } from '@vercel/blob';
import { isCategorySlug } from '../_lib/categories.js';
import { writeManifest } from '../_lib/manifest.js';
import { isAuthenticated, unauthorizedResponse } from '../_lib/session.js';

interface DeleteBody {
  pathname?: unknown;
}

export async function POST(request: Request): Promise<Response> {
  if (!isAuthenticated(request)) {
    return unauthorizedResponse();
  }

  let body: DeleteBody;
  try {
    body = (await request.json()) as DeleteBody;
  } catch {
    return new Response(JSON.stringify({ error: 'Corpo da requisição inválido.' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    });
  }

  const { pathname } = body;
  if (typeof pathname !== 'string') {
    return new Response(JSON.stringify({ error: 'pathname é obrigatório.' }), {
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

  // Apaga o arquivo primeiro; se isso falhar, o manifest não é tocado (evita ponteiro
  // pra um blob que já não existe mais... ao contrário do caso inverso, que só deixaria
  // um blob órfão e inofensivo pra trás).
  await del(pathname);

  const manifest = await writeManifest((current) => ({
    ...current,
    [category]: (current[category] ?? []).filter((photo) => photo.pathname !== pathname),
  }));

  return new Response(JSON.stringify({ ok: true, photos: manifest[category] ?? [] }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}
