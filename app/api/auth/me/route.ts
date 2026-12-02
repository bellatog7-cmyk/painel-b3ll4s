import { NextResponse } from 'next/server';
import { currentSession } from '@/lib/auth';
export async function GET() {
  const session = await currentSession();
  if (!session) return NextResponse.json({ error: 'Sessão encerrada.' }, { status: 401 });
  return NextResponse.json(session);
}
