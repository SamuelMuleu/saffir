import { isAuthenticated } from '../_lib/session.js';

export async function GET(request: Request): Promise<Response> {
  return new Response(JSON.stringify({ authenticated: isAuthenticated(request) }), {
    status: 200,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}
