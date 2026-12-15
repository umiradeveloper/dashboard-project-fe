'use client';
import clsx from 'clsx';
import { AlertCircle, CheckCircle2, Loader2, UserPlus, X } from 'lucide-react';
import { FormEvent, ReactNode, useEffect, useRef, useState } from 'react';
import { passwordOk, PasswordField } from '@/components/PasswordField';
import { ErrorState, PageHeader, Skeleton } from '@/components/ui';
import { AppUser, send, useApi } from '@/lib/api';
import { waktuLalu } from '@/lib/format';

type Dialog = { kind: 'add' } | { kind: 'reset'; user: AppUser } | null;

export default function PenggunaPage() {
  const { data, error, mutate } = useApi<AppUser[]>('/api/users');
  const { data: me } = useApi<{ user: AppUser }>('/api/auth/me');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  async function toggle(u: AppUser) {
    setBusyId(u.id);
    setNotice(null);
    try {
      await send(`/api/users/${u.id}`, 'PATCH', { isActive: !u.isActive });
      setNotice({ ok: true, text: u.isActive ? `${u.name} dinonaktifkan dan langsung keluar dari dashboard.` : `${u.name} diaktifkan kembali.` });
      await mutate();
    } catch (e) {
      setNotice({ ok: false, text: (e as Error).message });
    } finally {
      setBusyId(null);
    }
  }

  const active = data?.filter((u) => u.isActive).length ?? 0;

  return (
    <>
      <PageHeader title="Pengguna"
        actions={<button className="btn-primary" onClick={() => setDialog({ kind: 'add' })}><UserPlus className="h-4 w-4" />Tambah pengguna</button>}>
        Semua pengguna aktif dapat melihat seluruh dashboard dan mengelola akun. Akun yang dinonaktifkan langsung keluar.
      </PageHeader>

      {notice && (
        <p className={clsx('mb-4 flex items-center gap-2 rounded-xl px-4 py-3 text-sm', notice.ok ? 'bg-done-soft text-done' : 'bg-lost-soft text-lost')} role="status">
          {notice.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}{notice.text}
        </p>
      )}
      {error && <ErrorState error={error} onRetry={() => mutate()} />}
      {!data && !error && <Skeleton className="h-64 w-full rounded-2xl" />}

      {data && (
        <section className="panel overflow-hidden">
          <header className="flex items-center justify-between px-5 py-4">
            <h2 className="panel-title">{data.length} akun</h2>
            <span className="text-sm text-ink-500">{active} aktif</span>
          </header>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">Nama</th>
                  <th className="th">Status</th>
                  <th className="th">Login terakhir</th>
                  <th className="th text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody>
                {data.map((u) => {
                  const self = me?.user.id === u.id;
                  return (
                    <tr key={u.id} className={clsx(!u.isActive && 'bg-paper/60')}>
                      <td className="td">
                        <p className={clsx('font-semibold', !u.isActive && 'text-ink-400')}>{u.name}{self && <span className="ml-2 text-xs font-normal text-ink-500">(Anda)</span>}</p>
                        <p className="text-xs text-ink-500">{u.email}</p>
                      </td>
                      <td className="td">
                        <span className={clsx('chip', u.isActive ? 'bg-done-soft text-done' : 'bg-ink-100 text-ink-500')}>{u.isActive ? 'Aktif' : 'Nonaktif'}</span>
                      </td>
                      <td className="td text-ink-700">{u.lastLoginAt ? waktuLalu(u.lastLoginAt) : 'Belum pernah'}</td>
                      <td className="td">
                        <div className="flex justify-end gap-1">
                          {!self && (
                            <>
                              <button className="btn-ghost px-3 py-1.5" onClick={() => setDialog({ kind: 'reset', user: u })} disabled={!u.isActive}>Reset password</button>
                              <button className={clsx('btn-ghost px-3 py-1.5', u.isActive ? 'text-lost' : 'text-done')} onClick={() => toggle(u)} disabled={busyId === u.id}>
                                {busyId === u.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                                {u.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                              </button>
                            </>
                          )}
                          {self && <span className="px-3 py-1.5 text-sm text-ink-400">Ganti password lewat menu akun</span>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {dialog?.kind === 'add' && (
        <AddUserDialog onClose={() => setDialog(null)} onDone={async (u) => { setDialog(null); setNotice({ ok: true, text: `Akun ${u.email} dibuat. Beri tahu password awalnya secara langsung.` }); await mutate(); }} />
      )}
      {dialog?.kind === 'reset' && (
        <ResetDialog user={dialog.user} onClose={() => setDialog(null)} onDone={() => { setDialog(null); setNotice({ ok: true, text: `Password ${dialog.user.name} di-reset. Sesi lamanya sudah berakhir.` }); }} />
      )}
    </>
  );
}

function Modal({ title, sub, onClose, children }: { title: string; sub?: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLInputElement>('input')?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <button className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]" aria-label="Tutup" onClick={onClose} />
      <div ref={ref} className="drawer-in relative w-full max-w-md rounded-2xl bg-white p-6 shadow-drawer">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="modal-title" className="text-lg font-bold">{title}</h2>
            {sub && <p className="mt-0.5 text-sm text-ink-500">{sub}</p>}
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-100" aria-label="Tutup"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function FormError({ text }: { text: string | null }) {
  if (!text) return null;
  return <p className="mt-4 flex items-start gap-2 rounded-xl bg-lost-soft px-4 py-3 text-sm text-lost" role="alert"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{text}</p>;
}

function AddUserDialog({ onClose, onDone }: { onClose: () => void; onDone: (u: AppUser) => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) return setError('Nama minimal 2 karakter.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Format email tidak valid.');
    if (!passwordOk(password)) return setError('Password minimal 8 karakter dan berisi huruf serta angka.');
    setBusy(true);
    try {
      onDone(await send<AppUser>('/api/users', 'POST', { name, email, password }));
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal title="Tambah pengguna" sub="Pengguna baru langsung bisa masuk dengan email dan password ini." onClose={onClose}>
      <FormError text={error} />
      <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
        <div>
          <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-ink-700">Nama</label>
          <input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off"
            className="w-full rounded-lg border-0 bg-white px-3 py-2.5 text-sm ring-1 ring-ink-200 focus:outline-none focus:ring-2 focus:ring-w1" />
        </div>
        <div>
          <label htmlFor="new-email" className="mb-1.5 block text-sm font-medium text-ink-700">Email</label>
          <input id="new-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" placeholder="nama@umira.co.id"
            className="w-full rounded-lg border-0 bg-white px-3 py-2.5 text-sm ring-1 ring-ink-200 focus:outline-none focus:ring-2 focus:ring-w1" />
        </div>
        <PasswordField id="new-password" label="Password awal" value={password} onChange={setPassword} autoComplete="new-password" hint />
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Batal</button>
          <button type="submit" className="btn-primary" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Tambah pengguna</button>
        </div>
      </form>
    </Modal>
  );
}

function ResetDialog({ user, onClose, onDone }: { user: AppUser; onClose: () => void; onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!passwordOk(password)) return setError('Password minimal 8 karakter dan berisi huruf serta angka.');
    setBusy(true);
    try {
      await send(`/api/users/${user.id}`, 'PATCH', { password });
      onDone();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal title={`Reset password ${user.name}`} sub={`${user.email} akan keluar dari semua perangkat dan masuk dengan password baru ini.`} onClose={onClose}>
      <FormError text={error} />
      <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
        <PasswordField id="reset-password" label="Password baru" value={password} onChange={setPassword} autoComplete="new-password" hint />
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Batal</button>
          <button type="submit" className="btn-primary" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Reset password</button>
        </div>
      </form>
    </Modal>
  );
}
