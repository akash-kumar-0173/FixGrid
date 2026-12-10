import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET() {
  try {
    const row = db.prepare('SELECT 1 AS ok').get() as { ok: number };
    return NextResponse.json({
      status: 'ok',
      db: row?.ok === 1 ? 'connected' : 'error',
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { status: 'error', db: 'disconnected' },
      { status: 503 }
    );
  }
}
