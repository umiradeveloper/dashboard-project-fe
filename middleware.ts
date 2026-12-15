import { NextRequest, NextResponse } from 'next/server';

/**
 * Halaman dashboard hanya untuk pengguna yang sudah login.
 * Middleware hanya memeriksa ada/tidaknya cookie sesi; keabsahannya diperiksa backend
 * di setiap permintaan data (sesi tidak sah → 401 → kembali ke /login).
 */
export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (pathname === '/login') return NextResponse.next();
  if (!req.cookies.get('umira_session')) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.search = pathname === '/' ? '' : `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // semua halaman kecuali /api (diperiksa backend), aset Next.js dan file statis
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|svg|ico|woff2?)$).*)'],
};
