'use client';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { passwordOk, PasswordField } from '@/components/PasswordField';
import { PageHeader } from '@/components/ui';
import { AppUser, send, useApi } from '@/lib/api';

export default function AkunPage() {
  const { data } = useApi<{ user: AppUser }>('/api/auth/me');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setDone(false);
    if (!current) return setError('Isi password saat ini.');
    if (!passwordOk(next)) return setError('Password baru minimal 8 karakter dan berisi huruf serta angka.');
    if (next !== confirm) return setError('Konfirmasi password baru tidak sama.');
    setBusy(true);
    try {
      await send('/api/auth/change-password', 'POST', { currentPassword: current, newPassword: next });
      setDone(true);
      setCurrent('');
      setNext('');
      setConfirm('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Akun saya">
        {data ? `${data.user.name}, ${data.user.email}` : 'Memuat…'}
      </PageHeader>

      <section className="panel max-w-xl p-6">
        <h2 className="panel-title">Ganti password</h2>
        <p className="panel-sub mt-0.5">Setelah diganti, sesi di perangkat lain otomatis keluar. Sesi ini tetap aktif.</p>

        {done && (
          <p className="mt-5 flex items-center gap-2 rounded-xl bg-done-soft px-4 py-3 text-sm text-done" role="status">
            <CheckCircle2 className="h-4 w-4" />Password diganti. Perangkat lain perlu masuk lagi dengan password baru.
          </p>
        )}
        {error && (
          <p className="mt-5 flex items-start gap-2 rounded-xl bg-lost-soft px-4 py-3 text-sm text-lost" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}
          </p>
        )}

        <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
          <PasswordField id="current" label="Password saat ini" value={current} onChange={setCurrent} autoComplete="current-password" />
          <PasswordField id="new" label="Password baru" value={next} onChange={setNext} autoComplete="new-password" hint />
          <PasswordField id="confirm" label="Ulangi password baru" value={confirm} onChange={setConfirm} autoComplete="new-password" />
          <button type="submit" disabled={busy} className="btn-primary">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Ganti password
          </button>
        </form>
      </section>
    </>
  );
}
