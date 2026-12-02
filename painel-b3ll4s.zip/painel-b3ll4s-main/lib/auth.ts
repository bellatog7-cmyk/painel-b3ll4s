import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

const cookieName = 'b3ll4s_session';
function secretKey() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error('Configure SESSION_SECRET com pelo menos 32 caracteres.');
  return new TextEncoder().encode(value);
}

export async function createSession(username: string) {
  return new SignJWT({ username, role: 'admin' }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('8h').sign(secretKey());
}

export async function readSession(token?: string) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (typeof payload.username !== 'string' || payload.role !== 'admin') return null;
    return { username: payload.username, role: 'admin' as const };
  } catch { return null; }
}

export async function currentSession() {
  const jar = await cookies();
  return readSession(jar.get(cookieName)?.value);
}

export const sessionCookie = cookieName;
