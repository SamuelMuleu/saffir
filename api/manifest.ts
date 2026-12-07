import { readManifest } from './_lib/manifest.js';

/**
 * Endpoint público (sem autenticação) consumido pelo site em tempo de execução.
 * Cache curto: uma foto nova enviada pelo painel de admin deve aparecer aqui em
 * segundos, não em até 1 mês (o padrão do Blob para o arquivo do manifest em si).
 */
export async function GET(): Promise<Response> {
  const manifest = await readManifest();
  return new Response(JSON.stringify(manifest), {
    status: 200,
    headers: {
      'content-type': 'application/json',
      'cache-control': 'public, max-age=15, stale-while-revalidate=60',
    },
  });
}
