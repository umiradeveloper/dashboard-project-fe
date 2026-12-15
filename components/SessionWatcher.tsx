'use client';

import { useEffect, useRef } from 'react';
import useSWR from 'swr';
import { AppUser, fetcher } from '@/lib/api';
import { endSession, onSessionEndedElsewhere } from '@/lib/session';

type Me = { user: AppUser; expiresAt: string | null; serverTime: string };

/**
 * Menjaga sesi tetap jujur:
 * - cek /api/auth/me tiap menit & saat tab kembali aktif → jika server menolak (401), langsung keluar;
 * - pasang hitung mundur sampai waktu sesi berakhir → keluar tepat waktu walau halaman didiamkan;
 * - jika tab lain keluar / sesinya habis, tab ini ikut pindah ke halaman Masuk.
 */
export function SessionWatcher() {
  const { data } = useSWR<Me>('/api/auth/me', fetcher, {
    refreshInterval: 60_000,
    revalidateOnFocus: true,
    keepPreviousData: true,
  });
  // tenggat dalam jam komputer pengguna (dikoreksi dengan selisih jam server)
  const deadline = useRef<number | null>(null);

  useEffect(() => onSessionEndedElsewhere(), []);

  useEffect(() => {
    if (!data?.expiresAt) return;
    const left = Date.parse(data.expiresAt) - Date.parse(data.serverTime);
    deadline.current = Date.now() + left;
    if (left <= 0) {
      void endSession('expired');
      return;
    }
    // setTimeout maksimal ~24,8 hari; sesi kita jauh di bawah itu
    const t = window.setTimeout(() => void endSession('expired'), Math.min(left, 2_000_000_000));
    return () => window.clearTimeout(t);
  }, [data?.expiresAt, data?.serverTime]);

  useEffect(() => {
    // Laptop tidur / tab dibekukan → timer bisa terlambat; cek lagi saat pengguna kembali
    const check = () => {
      if (document.visibilityState === 'visible' && deadline.current !== null && Date.now() >= deadline.current) {
        void endSession('expired');
      }
    };
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    return () => {
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
    };
  }, []);

  return null;
}
