import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

const WEBHOOK_SECRET =
  process.env.PAYMENT_WEBHOOK_SECRET ?? 'localfix_test_webhook_secret';

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-webhook-signature') ?? '';

    const expectedSig = crypto
      .createHmac('sha256', WEBHOOK_SECRET)
      .update(rawBody)
      .digest('hex');

    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSig);

    if (
      sigBuf.length !== expBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expBuf)
    ) {
      return NextResponse.json(
        { error: 'Invalid webhook signature' },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody);
    const { bookingId, paymentId, amountInr, idempotencyKey } = payload;
    const now = new Date().toISOString();

    const existing = db
      .prepare('SELECT payment_id FROM idempotency_keys WHERE key = ?')
      .get(idempotencyKey);

    if (existing) {
      return NextResponse.json({ ok: true, idempotentReplay: true });
    }

    const generatedOtp = String(Math.floor(1000 + Math.random() * 9000));
    db.prepare(
      'INSERT INTO idempotency_keys (key, payment_id, created_at) VALUES (?, ?, ?)'
    ).run(idempotencyKey, paymentId, now);

    db.prepare(
      `UPDATE bookings SET escrow_status = 'ESCROW_LOCKED', quoted_amount_inr = ?, job_otp = ?, payment_id = ?, updated_at = ? WHERE id = ?`
    ).run(Number(amountInr) || 0, generatedOtp, paymentId, now, bookingId);

    return NextResponse.json({
      ok: true,
      status: 'ESCROW_LOCKED',
      jobOtp: generatedOtp,
    });
  } catch {
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    );
  }
}
