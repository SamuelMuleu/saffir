import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { isCategorySlug } from '../_lib/categories.js';
import { isAuthenticated, unauthorizedResponse } from '../_lib/session.js';

const ALLOWED_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8MB — generoso, já que o navegador comprime antes de enviar
const PHOTO_CACHE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // pathname tem sufixo aleatório único: pode cachear "para sempre"

export async function POST(request: Request): Promise<Response> {
  if (!isAuthenticated(request)) {
    return unauthorizedResponse();
  }

  try {
    const body = (await request.json()) as HandleUploadBody;
    const result = await handleUpload({
      request,
      body,
      onBeforeGenerateToken: async (pathname) => {
        const [folder, category] = pathname.split('/');
        if (folder !== 'catalog' || !category || !isCategorySlug(category)) {
          throw new Error(`Categoria inválida no caminho de upload: "${pathname}".`);
        }

        return {
          allowedContentTypes: ALLOWED_CONTENT_TYPES,
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
          addRandomSuffix: true,
          cacheControlMaxAge: PHOTO_CACHE_MAX_AGE_SECONDS,
        };
      },
      // Sem onUploadCompleted de propósito: dependeria de um webhook público do Vercel
      // Blob até este deploy, o que não funciona em desenvolvimento local. Em vez disso,
      // o navegador confirma o upload chamando POST /api/admin/confirm depois que
      // upload() resolve — mais simples de testar e de raciocinar sobre.
    });

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Falha ao gerar token de upload.';
    return new Response(JSON.stringify({ error: message }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    });
  }
}
