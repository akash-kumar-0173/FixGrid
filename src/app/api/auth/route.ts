import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const role = req.cookies.get('localfix_role')?.value ?? null;
  const name = req.cookies.get('localfix_user')?.value ?? null;
  return NextResponse.json({ authenticated: Boolean(role), role, name });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const role = body?.role === 'technician' ? 'technician' : 'customer';
  const name =
    typeof body?.name === 'string' && body.name.trim()
      ? body.name.trim()
      : role === 'technician'
      ? 'Rajesh Kumar'
      : 'Customer';

  const res = NextResponse.json({ ok: true, role, name });
  res.cookies.set('localfix_role', role, { httpOnly: true, path: '/' });
  res.cookies.set('localfix_user', name, { httpOnly: true, path: '/' });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete('localfix_role');
  res.cookies.delete('localfix_user');
  return res;
}
