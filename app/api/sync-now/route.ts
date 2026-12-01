import { NextResponse } from 'next/server';

/**
 * Proxy sisi server untuk memicu sinkronisasi. Token SYNC_TOKEN tetap di server
 * (tidak pernah dikirim ke browser).
 */
export async function POST() {
  const api = process.env.API_URL || 'http://localhost:4000';
  try {
    const res = await fetch(`${api}/api/sync`, {
      method: 'POST',
      headers: process.env.SYNC_TOKEN ? { 'x-sync-token': process.env.SYNC_TOKEN } : {},
      cache: 'no-store',
    });
    const body = await res.json().catch(() => ({}));
    return NextResponse.json(body, { status: res.status });
  } catch {
    return NextResponse.json({ message: 'Server API tidak dapat dihubungi' }, { status: 502 });
  }
}
