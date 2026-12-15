/**
 * Mengakhiri sesi di browser dengan satu cara yang sama, apa pun penyebabnya:
 * sesi kedaluwarsa, akun dinonaktifkan / password di-reset (server menjawab 401),
 * atau pengguna menekan Keluar di tab lain.
 *
 * Yang dilakukan: hapus cookie sesi (POST /api/auth/logout), beri tahu tab lain,
 * lalu pindah ke halaman Masuk dengan alamat halaman semula agar bisa kembali setelah login.
 */
const CHANNEL = 'umira-session';
let ending = false;

export type EndReason = 'expired' | 'logout';

function channel(): BroadcastChannel | null {
  try {
    return typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CHANNEL);
  } catch {
    return null;
  }
}

function goToLogin(reason: EndReason) {
  if (typeof window === 'undefined' || window.location.pathname === '/login') return;
  if (reason === 'logout') {
    window.location.replace('/login');
    return;
  }
  const next = window.location.pathname + window.location.search;
  const q = new URLSearchParams({ expired: '1' });
  if (next !== '/') q.set('next', next);
  window.location.replace(`/login?${q.toString()}`);
}

/** Akhiri sesi di tab ini dan semua tab lain. Aman dipanggil berkali-kali. */
export async function endSession(reason: EndReason = 'expired') {
  if (ending || typeof window === 'undefined' || window.location.pathname === '/login') return;
  ending = true;
  try {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin', cache: 'no-store' });
  } catch {
    // tetap lanjut ke halaman Masuk walau server tidak terjangkau
  }
  const ch = channel();
  ch?.postMessage(reason);
  ch?.close();
  goToLogin(reason);
}

/** Dengarkan tab lain; mengembalikan fungsi untuk berhenti mendengarkan. */
export function onSessionEndedElsewhere(): () => void {
  const ch = channel();
  if (!ch) return () => {};
  ch.onmessage = (e) => {
    if (ending) return;
    ending = true;
    goToLogin(e.data === 'logout' ? 'logout' : 'expired');
  };
  return () => ch.close();
}
