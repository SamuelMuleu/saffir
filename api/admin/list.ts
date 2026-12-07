import { readManifest } from '../_lib/manifest.js';
import { isAuthenticated, unauthorizedResponse } from '../_lib/session.js';

export async function GET(request: Request): Promise<Response> {
  if (!isAuthenticated(request)) {
    return unauthorizedResponse();
  }

  const manifest = await readManifest();
  return new Response(JSON.stringify(manifest), {
    status: 200,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}
