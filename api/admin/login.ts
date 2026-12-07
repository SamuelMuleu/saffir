import { buildSessionCookie, createSessionToken, isCorrectPassword } from '../_lib/session.js';

export async function POST(request: Request): Promise<Response> {
  let password: unknown;
  try {
    const body = (await request.json()) as { password?: unknown };
    password = body.password;
  } catch {
    return new Response(JSON.stringify({ error: 'Corpo da requisição inválido.' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    });
  }

  if (typeof password !== 'string' || !isCorrectPassword(password)) {
    return new Response(JSON.stringify({ error: 'Senha incorreta.' }), {
      status: 401,
      headers: { 'content-type': 'application/json' },
    });
  }

  const token = createSessionToken();
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      'content-type': 'application/json',
      'set-cookie': buildSessionCookie(token, request),
    },
  });
}
