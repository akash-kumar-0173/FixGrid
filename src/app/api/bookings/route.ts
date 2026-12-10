import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { TECHNICIANS } from '@/lib/technicians';

interface BookingRow {
  id: string;
  query: string;
  diagnosis_json: string;
  technician_id: string | null;
  escrow_status: string;
  quoted_amount_inr: number;
  job_otp: string | null;
  payment_id: string | null;
  created_at: string;
  updated_at: string;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const all = searchParams.get('all') === 'true';
  const id = searchParams.get('id');

  if (all) {
    const rows = db
      .prepare('SELECT * FROM bookings ORDER BY updated_at DESC LIMIT 20')
      .all() as BookingRow[];

    return NextResponse.json({
      bookings: rows.map((b) => ({
        id: b.id,
        query: b.query,
        diagnosis: JSON.parse(b.diagnosis_json),
        technician: b.technician_id
          ? TECHNICIANS.find((t) => t.id === b.technician_id) ?? null
          : null,
        escrowStatus: b.escrow_status,
        quotedAmountInr: b.quoted_amount_inr,
        updatedAt: b.updated_at,
      })),
    });
  }

  const booking = (
    id
      ? db.prepare('SELECT * FROM bookings WHERE id = ?').get(id)
      : db
          .prepare('SELECT * FROM bookings ORDER BY updated_at DESC LIMIT 1')
          .get()
  ) as BookingRow | undefined;

  if (!booking) {
    return NextResponse.json({ booking: null, messages: [] });
  }

  const messages = db
    .prepare('SELECT * FROM messages WHERE booking_id = ? ORDER BY rowid ASC')
    .all(booking.id) as {
    id: string;
    sender: string;
    text: string;
    image_url: string | null;
    quote_json: string | null;
    timestamp: string;
  }[];

  const technician = booking.technician_id
    ? TECHNICIANS.find((t) => t.id === booking.technician_id) ?? null
    : null;

  return NextResponse.json({
    booking: {
      id: booking.id,
      query: booking.query,
      diagnosis: JSON.parse(booking.diagnosis_json),
      technician,
      escrowStatus: booking.escrow_status,
      quotedAmountInr: booking.quoted_amount_inr,
      jobOtp: booking.job_otp ?? '',
      paymentId: booking.payment_id ?? '',
    },
    messages: messages.map((m) => ({
      id: m.id,
      sender: m.sender,
      text: m.text,
      imageUrl: m.image_url ?? undefined,
      timestamp: m.timestamp,
      quote: m.quote_json ? JSON.parse(m.quote_json) : undefined,
    })),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, query, diagnosis } = body;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO bookings (id, query, diagnosis_json, escrow_status, created_at, updated_at)
       VALUES (?, ?, ?, 'NONE', ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         query = excluded.query,
         diagnosis_json = excluded.diagnosis_json,
         updated_at = excluded.updated_at`
    ).run(id, query, JSON.stringify(diagnosis), now, now);

    return NextResponse.json({ ok: true, id });
  } catch {
    return NextResponse.json({ error: 'Failed to save booking' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { bookingId, technicianId, escrowStatus, quotedAmountInr, message } =
      body;
    const now = new Date().toISOString();

    if (technicianId !== undefined) {
      db.prepare(
        `UPDATE bookings SET technician_id = ?, escrow_status = COALESCE(?, escrow_status), quoted_amount_inr = COALESCE(?, quoted_amount_inr), updated_at = ? WHERE id = ?`
      ).run(
        technicianId,
        escrowStatus ?? null,
        quotedAmountInr ?? null,
        now,
        bookingId
      );
    }

    if (message) {
      db.prepare(
        `INSERT OR IGNORE INTO messages (id, booking_id, sender, text, image_url, quote_json, timestamp)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(
        message.id,
        bookingId,
        message.sender,
        message.text,
        message.imageUrl ?? null,
        message.quote ? JSON.stringify(message.quote) : null,
        message.timestamp
      );
      db.prepare(`UPDATE bookings SET updated_at = ? WHERE id = ?`).run(
        now,
        bookingId
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to update booking' },
      { status: 500 }
    );
  }
}
