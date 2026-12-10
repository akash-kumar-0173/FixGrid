import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, bookingId, amountInr, idempotencyKey, otp, expectedOtp } =
      body ?? {};

    if (action === 'lock_escrow') {
      if (!idempotencyKey || typeof idempotencyKey !== 'string') {
        return NextResponse.json(
          { error: 'Missing idempotencyKey' },
          { status: 400 }
        );
      }

      const existing = db
        .prepare('SELECT payment_id FROM idempotency_keys WHERE key = ?')
        .get(idempotencyKey) as { payment_id: string } | undefined;

      const paymentId =
        existing?.payment_id ?? `pay_test_${idempotencyKey.slice(0, 8)}`;
      const generatedOtp = String(Math.floor(1000 + Math.random() * 9000));
      const now = new Date().toISOString();

      if (!existing) {
        db.prepare(
          'INSERT INTO idempotency_keys (key, payment_id, created_at) VALUES (?, ?, ?)'
        ).run(idempotencyKey, paymentId, now);
      }

      if (bookingId) {
        db.prepare(
          `UPDATE bookings SET escrow_status = 'ESCROW_LOCKED', quoted_amount_inr = ?, job_otp = ?, payment_id = ?, updated_at = ? WHERE id = ?`
        ).run(Number(amountInr) || 0, generatedOtp, paymentId, now, bookingId);
      }

      return NextResponse.json({
        status: 'ESCROW_LOCKED',
        idempotentReplay: Boolean(existing),
        paymentId,
        amountInr: Number(amountInr) || 0,
        jobOtp: generatedOtp,
      });
    }

    if (action === 'release_escrow') {
      if (!otp || otp !== expectedOtp) {
        return NextResponse.json(
          { error: 'Invalid 4-digit job completion OTP.' },
          { status: 400 }
        );
      }

      if (bookingId) {
        db.prepare(
          `UPDATE bookings SET escrow_status = 'OTP_VERIFIED_RELEASED', updated_at = ? WHERE id = ?`
        ).run(new Date().toISOString(), bookingId);
      }

      return NextResponse.json({
        status: 'OTP_VERIFIED_RELEASED',
        releasedAt: new Date().toISOString(),
      });
    }

    return NextResponse.json(
      { error: 'Unsupported escrow action' },
      { status: 400 }
    );
  } catch {
    return NextResponse.json(
      { error: 'Escrow request failed.' },
      { status: 500 }
    );
  }
}
