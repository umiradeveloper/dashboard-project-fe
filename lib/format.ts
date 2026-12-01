/** Rp 692,8 M · Rp 3,40 T · Rp 250 jt */
export function rupiahShort(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n) || n === 0) return '—';
  const abs = Math.abs(n);
  const fmt = (v: number, d: number) => v.toLocaleString('id-ID', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  if (abs >= 1e12) return `Rp ${fmt(n / 1e12, 2)} T`;
  if (abs >= 1e9) return `Rp ${fmt(n / 1e9, 1)} M`;
  if (abs >= 1e6) return `Rp ${fmt(n / 1e6, 0)} jt`;
  return `Rp ${fmt(n, 0)}`;
}

export function rupiahFull(n: number | null | undefined): string {
  if (n == null) return '—';
  return n.toLocaleString('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
}

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export function parseISO(s: string): Date {
  return new Date(`${s.slice(0, 10)}T00:00:00Z`);
}

export function tgl(s: string | null | undefined, withYear = false): string {
  if (!s) return '—';
  const d = parseISO(s);
  return `${d.getUTCDate()} ${BULAN[d.getUTCMonth()]}${withYear ? ` ${d.getUTCFullYear()}` : ''}`;
}

export function hari(s: string): string {
  return HARI[parseISO(s).getUTCDay()];
}

export function bulanTahun(s: string | null | undefined): string {
  if (!s) return '—';
  const d = parseISO(s);
  return `${BULAN[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / 86_400_000);
}

export function relativeDay(ref: string, s: string): string {
  const d = daysBetween(ref, s);
  if (d === 0) return 'hari ini';
  if (d === 1) return 'besok';
  if (d === -1) return 'kemarin';
  if (d > 0) return `${d} hari lagi`;
  return `${-d} hari lalu`;
}

export function waktuLalu(iso: string | null | undefined): string {
  if (!iso) return 'belum pernah';
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'baru saja';
  if (diff < 3600) return `${Math.floor(diff / 60)} menit lalu`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} jam lalu`;
  return `${Math.floor(diff / 86400)} hari lalu`;
}

export const WILAYAH_LABEL: Record<string, string> = { W1: 'Wilayah 1', W2: 'Wilayah 2' };
