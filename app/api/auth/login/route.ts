import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { createSession, sessionCookie } from '@/lib/auth';

export const runtime = 'nodejs';

function sameSecret(input: string, expected: string) {
  const inputHash = createHash('sha256').update(input).digest();
  const expectedHash = createHash('sha256').update(expected).digest();
  return timingSafeEqual(inputHash, expectedHash);
}

export async function POST(request: Request) {
  try {
    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin) {
      return NextResponse.json({ error: 'Origem não autorizada.' }, { status: 403 });
    }

    const expectedUsername = process.env.PANEL_USERNAME?.trim().toLowerCase();
    const expectedPassword = process.env.PANEL_PASSWORD;
    if (!expectedUsername || !expectedPassword) {
      return NextResponse.json({ error: 'O acesso ainda não foi configurado no servidor.' }, { status: 503 });
    }

    const body = await request.json();
    const username = String(body.username || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (username.length > 64 || password.length > 256) {
      return NextResponse.json({ error: 'Usuário ou senha inválidos.' }, { status: 401 });
    }

    const valid = sameSecret(username, expectedUsername) && sameSecret(password, expectedPassword);
    if (!valid) return NextResponse.json({ error: 'Usuário ou senha inválidos.' }, { status: 401 });

    const token = await createSession(expectedUsername);
    const response = NextResponse.json({ username: expectedUsername, role: 'admin' });
    response.cookies.set(sessionCookie, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 8 * 60 * 60,
    });
    return response;
  } catch {
    return NextResponse.json({ error: 'Não foi possível acessar. Confira a configuração do servidor.' }, { status: 500 });
  }
}
