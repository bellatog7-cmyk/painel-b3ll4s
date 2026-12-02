import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

async function readSession(token?: string) {
  const secret = process.env.SESSION_SECRET;
  if (!token || !secret || secret.length < 32) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    if (typeof payload.username !== 'string' || (payload.role !== 'admin' && payload.role !== 'user')) return null;
    return { username: payload.username, role: payload.role };
  } catch { return null; }
}

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path === '/login' || path === '/api/auth/login' || path === '/favicon.ico' || path === '/assets/mask-logo.png' || path.startsWith('/_next/')) return NextResponse.next();
  const session = await readSession(request.cookies.get('b3ll4s_session')?.value);
  if (!session) {
    if (path.startsWith('/api/')) return NextResponse.json({ error: 'Acesso não autenticado.' }, { status: 401 });
    const login = new URL('/login', request.url);
    login.searchParams.set('next', path + request.nextUrl.search);
    return NextResponse.redirect(login);
  }
  if ((path === '/admin' || path.startsWith('/api/admin/')) && session.role !== 'admin') {
    if (path.startsWith('/api/')) return NextResponse.json({ error: 'Acesso restrito ao administrador.' }, { status: 403 });
    return NextResponse.redirect(new URL('/', request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ['/((?!_next/static|_next/image).*)'] };
