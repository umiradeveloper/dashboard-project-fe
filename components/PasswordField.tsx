'use client';
import clsx from 'clsx';
import { Check, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

export function PasswordField({ id, label, value, onChange, autoComplete, hint }: {
  id: string; label: string; value: string; onChange: (v: string) => void; autoComplete: string; hint?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink-700">{label}</label>
      <div className="relative">
        <input id={id} type={show ? 'text' : 'password'} autoComplete={autoComplete} value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-lg border-0 bg-white px-3 py-2.5 pr-11 text-sm ring-1 ring-ink-200 focus:outline-none focus:ring-2 focus:ring-w1" />
        <button type="button" onClick={() => setShow(!show)} aria-pressed={show}
          aria-label={show ? `Sembunyikan ${label.toLowerCase()}` : `Tampilkan ${label.toLowerCase()}`}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-ink-400 hover:text-ink">
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {hint && <PasswordRules value={value} />}
    </div>
  );
}

/** Aturan sama dengan backend: ≥ 8 karakter, berisi huruf dan angka. */
export function passwordOk(p: string) {
  return p.length >= 8 && p.length <= 72 && /[A-Za-z]/.test(p) && /\d/.test(p);
}

function PasswordRules({ value }: { value: string }) {
  const rules = [
    { ok: value.length >= 8, label: 'Minimal 8 karakter' },
    { ok: /[A-Za-z]/.test(value) && /\d/.test(value), label: 'Berisi huruf dan angka' },
  ];
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {rules.map((r) => (
        <li key={r.label} className={clsx('flex items-center gap-1', r.ok ? 'text-done' : 'text-ink-400')}>
          <Check className={clsx('h-3.5 w-3.5', !r.ok && 'opacity-40')} />
          {r.label}
        </li>
      ))}
    </ul>
  );
}
