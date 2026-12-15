import { NextRequest, NextResponse } from 'next/server';

/**
 * Proxy sisi server untuk memicu sinkronisasi atas nama pengguna yang sedang login
 * (cookie sesi diteruskan ke backend; backend yang memeriksa login).
 */
export async function POST(req: NextRequest) {
  const api = process.env.API_URL || 'http://localhost:4000';
  try {
    const res = await fetch(`${api}/api/sync`, {
      method: 'POST',
      headers: { cookie: req.headers.get('cookie') || '' },
      cache: 'no-store',
    });
    const body = await res.json().catch(() => ({}));
    return NextResponse.json(body, { status: res.status });
  } catch {
    return NextResponse.json({ message: 'Server API tidak dapat dihubungi' }, { status: 502 });
  }
}
