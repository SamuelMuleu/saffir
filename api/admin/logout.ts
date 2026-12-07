import { buildClearCookie } from '../_lib/session.js';

export async function POST(request: Request): Promise<Response> {
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      'content-type': 'application/json',
      'set-cookie': buildClearCookie(request),
    },
  });
}
