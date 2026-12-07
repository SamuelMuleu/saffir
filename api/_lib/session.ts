import { createHmac, timingSafeEqual } from 'node:crypto';

const COOKIE_NAME = 'saffir_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 dias

function getSessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) {
    throw new Error('ADMIN_SESSION_SECRET não está configurado nas variáveis de ambiente.');
  }
  return secret;
}

function sign(payload: string): string {
  return createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
}

/** Compara dois valores em tempo constante, sem lançar quando o tamanho difere. */
function safeEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  if (bufferA.length !== bufferB.length) return false;
  return timingSafeEqual(bufferA, bufferB);
}

/** Verifica a senha informada contra ADMIN_PASSWORD, em tempo constante. */
export function isCorrectPassword(candidate: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  return safeEqual(candidate, expected);
}

export function createSessionToken(): string {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + SESSION_TTL_SECONDS * 1000 })).toString(
    'base64url'
  );
  return `${payload}.${sign(payload)}`;
}

export function isValidSessionToken(token: string | null | undefined): boolean {
  if (!token) return false;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return false;
  if (!safeEqual(sign(payload), signature)) return false;

  try {
    const { exp } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as { exp: number };
    return typeof exp === 'number' && Date.now() < exp;
  } catch {
    return false;
  }
}

function isHttpsRequest(request: Request): boolean {
  return new URL(request.url).protocol === 'https:';
}

/** Monta o header Set-Cookie para iniciar sessão. `Secure` só é aplicado em HTTPS (produção). */
export function buildSessionCookie(token: string, request: Request): string {
  const secure = isHttpsRequest(request) ? ' Secure;' : '';
  return `${COOKIE_NAME}=${token}; HttpOnly;${secure} SameSite=Strict; Path=/; Max-Age=${SESSION_TTL_SECONDS}`;
}

export function buildClearCookie(request: Request): string {
  const secure = isHttpsRequest(request) ? ' Secure;' : '';
  return `${COOKIE_NAME}=; HttpOnly;${secure} SameSite=Strict; Path=/; Max-Age=0`;
}

function getCookie(request: Request, name: string): string | null {
  const header = request.headers.get('cookie');
  if (!header) return null;
  for (const part of header.split(';')) {
    const trimmed = part.trim();
    if (trimmed.startsWith(`${name}=`)) {
      return trimmed.slice(name.length + 1);
    }
  }
  return null;
}

export function isAuthenticated(request: Request): boolean {
  return isValidSessionToken(getCookie(request, COOKIE_NAME));
}

/** Resposta padrão de "não autenticado", pronta pra `return` direto das rotas admin. */
export function unauthorizedResponse(): Response {
  return new Response(JSON.stringify({ error: 'Não autenticado.' }), {
    status: 401,
    headers: { 'content-type': 'application/json' },
  });
}
