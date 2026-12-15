'use client';
import clsx from 'clsx';
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, Suspense, useState } from 'react';
import { useSWRConfig } from 'swr';
import { send, STAGES } from '@/lib/api';

export default function LoginPage() {
  return (
    <Suspense>
      <LoginInner />
    </Suspense>
  );
}

/** Hanya izinkan tujuan di dalam aplikasi ini (mencegah open redirect). */
function safeNext(n: string | null): string {
  return n && n.startsWith('/') && !n.startsWith('//') && !n.startsWith('/login') ? n : '/';
}

function LoginInner() {
  const params = useSearchParams();
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const expired = params.get('expired') === '1';

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Isi email dan password.');
      return;
    }
    setBusy(true);
    try {
      await send('/api/auth/login', 'POST', { email, password });
      await mutate(() => true, undefined, { revalidate: false }); // bersihkan data sesi sebelumnya
      router.replace(safeNext(params.get('next')));
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Panel merek */}
      <section className="relative hidden overflow-hidden bg-ink px-12 py-12 text-white lg:flex lg:flex-col">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-base font-extrabold text-ink">U</span>
          <span className="leading-tight">
            <span className="block text-base font-bold">UMIRA</span>
            <span className="block text-sm text-white/55">Monitoring Busdev & Investor</span>
          </span>
        </div>

        <div className="my-auto max-w-[520px]">
          <h2 className="text-[34px] font-bold leading-[1.15] tracking-[-0.015em]">
            Setiap tender, dari meet up pertama sampai DP cair.
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/65">
            Pipeline Wilayah 1 dan 2, agenda tahapan, rekap pagu, dan kontak investor dalam satu tempat, diperbarui langsung dari Google Sheets.
          </p>

          {/* Rel 10 tahapan — motif yang sama dengan daftar proyek */}
          <div className="mt-12" aria-hidden>
            <div className="relative">
              <div className="absolute left-[5%] right-[5%] top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-white/15" />
              <div className="absolute left-[5%] top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-done" style={{ width: '40%' }} />
              <ol className="relative grid grid-cols-10">
                {STAGES.map((s, i) => (
                  <li key={s.key} className="flex justify-center">
                    <span className={clsx('block h-4 w-4 rounded-full border-2',
                      i < 5 ? 'border-done bg-done' : i === 5 ? 'border-amber bg-amber-soft' : 'border-white/25 bg-ink')} />
                  </li>
                ))}
              </ol>
            </div>
            <div className="mt-3 flex justify-between text-xs text-white/50">
              <span>Meet up 1</span>
              <span>Cair DP</span>
            </div>
          </div>
        </div>

        <p className="text-xs text-white/40">PT UMIRA · Business Development & Tender</p>
      </section>

      {/* Formulir */}
      <main className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-[400px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-ink text-base font-extrabold text-white">U</span>
            <span className="leading-tight">
              <span className="block text-base font-bold">UMIRA</span>
              <span className="block text-sm text-ink-500">Monitoring Busdev & Investor</span>
            </span>
          </div>

          <h1 className="text-[28px] font-bold tracking-[-0.01em]">Masuk</h1>
          <p className="mt-1.5 text-[15px] text-ink-500">Gunakan email dan password akun dashboard Anda.</p>

          {expired && !error && (
            <p className="mt-6 rounded-xl bg-amber-soft px-4 py-3 text-sm text-amber-ink" role="status">
              Sesi Anda sudah berakhir. Silakan masuk kembali.
            </p>
          )}
          {error && (
            <p className="mt-6 flex items-start gap-2 rounded-xl bg-lost-soft px-4 py-3 text-sm text-lost" role="alert">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </p>
          )}

          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            <Field label="Email" icon={Mail}>
              <input id="email" type="email" autoComplete="username" inputMode="email" autoFocus
                value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@umira.co.id"
                className="input py-2.5" aria-invalid={!!error} />
            </Field>
            <Field label="Password" icon={Lock}>
              <input id="password" type={show ? 'text' : 'password'} autoComplete="current-password"
                value={password} onChange={(e) => setPassword(e.target.value)}
                className="input py-2.5 pr-11" aria-invalid={!!error} />
              <button type="button" onClick={() => setShow(!show)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-ink-400 hover:text-ink"
                aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'} aria-pressed={show}>
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </Field>
            <button type="submit" disabled={busy} className="btn-primary w-full justify-center py-2.5 text-[15px]">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {busy ? 'Memeriksa…' : 'Masuk'}
            </button>
          </form>

          <p className="mt-8 border-t border-ink-100 pt-5 text-sm text-ink-500">
            Belum punya akun atau lupa password? Hubungi pengelola dashboard untuk dibuatkan akun atau di-reset.
          </p>
        </div>
      </main>
    </div>
  );
}

function Field({ label, icon: Icon, children }: { label: string; icon: typeof Mail; children: React.ReactNode }) {
  const id = label === 'Email' ? 'email' : 'password';
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink-700">{label}</label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        {children}
      </div>
    </div>
  );
}
