import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET() {
  const rows = db
    .prepare('SELECT * FROM manual_chunks ORDER BY created_at DESC')
    .all();
  return NextResponse.json({ chunks: rows });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { brand, model, category, section, errorCode, content } = body ?? {};
    if (!brand || !model || !category || !section || !content) {
      return NextResponse.json(
        { error: 'brand, model, category, section, and content are required.' },
        { status: 400 }
      );
    }

    const id = `man_${Date.now()}`;
    db.prepare(
      `INSERT INTO manual_chunks (id, brand, model, category, section, error_code, content, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      brand,
      model,
      category,
      section,
      errorCode ?? null,
      content,
      new Date().toISOString()
    );

    return NextResponse.json({ ok: true, id });
  } catch {
    return NextResponse.json(
      { error: 'Failed to ingest manual chunk.' },
      { status: 500 }
    );
  }
}
