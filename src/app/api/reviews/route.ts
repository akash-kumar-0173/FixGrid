import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import db from '@/lib/db';

const ReviewSchema = z.object({
  bookingId: z.string().min(1),
  technicianId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(500).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ReviewSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Valid bookingId, technicianId, and rating (1-5) required.' },
        { status: 400 }
      );
    }
    const { bookingId, technicianId, rating, comment } = parsed.data;

    const id = `rev_${Date.now()}`;
    db.prepare(
      `INSERT INTO reviews (id, booking_id, technician_id, rating, comment, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      bookingId,
      technicianId,
      Number(rating),
      typeof comment === 'string' ? comment.trim() : '',
      new Date().toISOString()
    );

    return NextResponse.json({ ok: true, id });
  } catch {
    return NextResponse.json(
      { error: 'Failed to save review.' },
      { status: 500 }
    );
  }
}
