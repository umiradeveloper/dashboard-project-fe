'use client';
import clsx from 'clsx';
import { BriefcaseBusiness, EyeOff, ClipboardList, Handshake, KeyRound, LayoutGrid, LogOut, Menu, RefreshCw, Sheet, TableProperties, UsersRound, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ReactNode, useState } from 'react';
import { useSWRConfig } from 'swr';
import { AppUser, SyncStatus, useApi } from '@/lib/api';
import { waktuLalu } from '@/lib/format';
import { endSession } from '@/lib/session';
import { menuForPath, useHiddenMenus } from '@/lib/visibility';
import { SessionWatcher } from './SessionWatcher';

const NAV = [
  { href: '/', label: 'Ringkasan', icon: LayoutGrid },
  { href: '/busdev', label: 'Proyek Busdev', icon: BriefcaseBusiness },
  { href: '/rekap', label: 'Rekap Pagu', icon: TableProperties },
  { href: '/rekapitulasi', label: 'Rekapitulasi Proyek', icon: ClipboardList },
  { href: '/mitra', label: 'Investor & JO', icon: Handshake },
  { href: '/sinkronisasi', label: 'Sinkronisasi', icon: Sheet },
  { href: '/pengguna', label: 'Pengguna', icon: UsersRound },
];

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) => (href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`));
  const menus = useHiddenMenus(path !== '/login');
  if (path === '/login') return <>{children}</>; // halaman login tanpa sidebar
  const current = menuForPath(path);
  const hiddenHere = current ? menus.hiddenTabs(current) : null;

  const nav = (
    <nav className="flex flex-col gap-1" aria-label="Navigasi utama">
      {NAV.filter(({ href }) => !menus.isHidden(href)).map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} onClick={() => setOpen(false)}
          aria-current={isActive(href) ? 'page' : undefined}
          className={clsx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors',
            isActive(href) ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/5 hover:text-white')}>
          <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
          {label}
        </Link>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_1fr]">
      <SessionWatcher />
      <div className="hidden bg-ink lg:block">
        <aside className="sticky top-0 flex h-screen flex-col px-4 py-6">
          <Brand />
          <div className="mt-8">{nav}</div>
          <div className="mt-auto space-y-3"><SyncCard /><UserCard /></div>
        </aside>
      </div>

      <div className="sticky top-0 z-40 flex items-center justify-between bg-ink px-4 py-3 lg:hidden">
        <Brand />
        <button onClick={() => setOpen(!open)} className="rounded-lg p-2 text-white" aria-label={open ? 'Tutup menu' : 'Buka menu'} aria-expanded={open}>
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open && <div className="sticky top-[60px] z-30 bg-ink px-4 pb-4 lg:hidden">{nav}<div className="mt-4 space-y-3"><SyncCard /><UserCard /></div></div>}

      <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
        <div className="mx-auto max-w-[1360px]">{hiddenHere ? <HiddenPage tabs={hiddenHere} /> : children}</div>
      </main>
    </div>
  );
}

/** Dibuka lewat alamat langsung padahal tab sumbernya disembunyikan di Google Sheets */
function HiddenPage({ tabs }: { tabs: string[] }) {
  const names = tabs.map((t) => `"${t}"`);
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} dan ${names.at(-1)}` : names[0];
  return (
    <section className="panel mx-auto mt-10 max-w-xl p-7 sm:p-8">
      <EyeOff className="h-6 w-6 text-ink-400" strokeWidth={2} />
      <h1 className="mt-4 text-xl font-bold">Halaman ini sedang disembunyikan</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-600">
        Tab {list} disembunyikan di Google Sheets, jadi menunya juga disembunyikan dari dashboard.
        Untuk menampilkannya lagi, munculkan tab tersebut di Google Sheets lalu tekan <b>Sinkronkan sekarang</b>.
      </p>
      <Link href="/" className="mt-5 inline-block text-sm font-semibold text-w1 hover:underline">Kembali ke Ringkasan</Link>
    </section>
  );
}

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-3 px-2">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-[15px] font-extrabold text-ink">U</span>
      <span className="leading-tight">
        <span className="block text-[15px] font-bold text-white">UMIRA</span>
        <span className="block text-xs text-white/55">Monitoring Busdev & Investor</span>
      </span>
    </Link>
  );
}

function SyncCard() {
  const { data } = useApi<SyncStatus>('/api/sync/status');
  const { mutate } = useSWRConfig();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const last = data?.sheets.map((s) => s.lastSyncedAt).filter(Boolean).sort().at(-1) ?? null;
  const failed = data?.sheets.filter((s) => s.lastStatus === 'FAILED').length ?? 0;

  async function run() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch('/api/sync-now', { method: 'POST' });
      if (res.status === 401) {
        void endSession('expired');
        return;
      }
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message || 'Sinkronisasi gagal');
      setMsg(body.status === 'SUCCESS' ? 'Data terbaru sudah dimuat' : 'Sebagian sheet gagal — lihat Sinkronisasi');
      await mutate(() => true);
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl bg-white/[0.06] p-4 text-white">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <span className={clsx('h-2 w-2 rounded-full', failed ? 'bg-amber' : 'bg-done')} />
        Google Sheets
      </div>
      <p className="mt-1 text-xs text-white/60">
        {failed ? `${failed} sheet gagal disinkronkan` : `Diperbarui ${waktuLalu(last)}`}
      </p>
      <button onClick={run} disabled={busy}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-white py-2 text-sm font-semibold text-ink hover:bg-white/90 disabled:opacity-70">
        <RefreshCw className={clsx('h-4 w-4', busy && 'animate-spin')} />
        {busy ? 'Menyinkronkan…' : 'Sinkronkan sekarang'}
      </button>
      {msg && <p className="mt-2 text-xs text-white/70" role="status">{msg}</p>}
    </div>
  );
}

function UserCard() {
  const { data } = useApi<{ user: AppUser }>('/api/auth/me');
  const { mutate } = useSWRConfig();
  const [busy, setBusy] = useState(false);
  const user = data?.user;
  const initials = (user?.name || '?').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  async function logout() {
    setBusy(true);
    await mutate(() => true, undefined, { revalidate: false });
    await endSession('logout'); // hapus cookie + tab lain ikut keluar
  }

  return (
    <div className="rounded-2xl px-2 pt-1 text-white">
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-bold" aria-hidden>{initials}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold" title={user?.name}>{user?.name ?? 'Memuat…'}</p>
          <p className="truncate text-xs text-white/55" title={user?.email}>{user?.email ?? ''}</p>
        </div>
      </div>
      <div className="mt-2 flex justify-between gap-1">
        <Link href="/akun" className="flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-medium text-white/65 hover:bg-white/10 hover:text-white">
          <KeyRound className="h-3.5 w-3.5" />Ganti password
        </Link>
        <button onClick={logout} disabled={busy}
          className="flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-medium text-white/65 hover:bg-white/10 hover:text-white disabled:opacity-50">
          <LogOut className="h-3.5 w-3.5" />Keluar
        </button>
      </div>
    </div>
  );
}
