'use client';
import clsx from 'clsx';
import { AlertTriangle, Inbox, Search, X } from 'lucide-react';
import { ReactNode } from 'react';

export function Panel({ title, sub, action, children, className, bodyClass }: {
  title?: ReactNode; sub?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; bodyClass?: string;
}) {
  return (
    <section className={clsx('panel', className)}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-4 px-5 pt-5">
          <div>
            {title && <h2 className="panel-title">{title}</h2>}
            {sub && <p className="panel-sub mt-0.5">{sub}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={clsx('p-5', bodyClass)}>{children}</div>
    </section>
  );
}

export function PageHeader({ title, children, actions }: { title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        <h1 className="text-[26px] font-bold leading-tight tracking-[-0.01em] text-ink">{title}</h1>
        {children && <p className="mt-1.5 text-[15px] leading-relaxed text-ink-500">{children}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function WilayahDot({ w, className }: { w: 'W1' | 'W2'; className?: string }) {
  return <span aria-hidden className={clsx('inline-block h-2 w-2 rounded-full', w === 'W1' ? 'bg-w1' : 'bg-w2', className)} />;
}

export function WilayahBadge({ w }: { w: 'W1' | 'W2' }) {
  return (
    <span className={clsx('chip', w === 'W1' ? 'bg-w1-soft text-w1' : 'bg-w2-soft text-w2')}>
      <WilayahDot w={w} />
      {w === 'W1' ? 'Wilayah 1' : 'Wilayah 2'}
    </span>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="relative block w-full sm:w-72">
      <span className="sr-only">{placeholder}</span>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
      <input className="input" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
      {value && (
        <button type="button" onClick={() => onChange('')} aria-label="Hapus pencarian"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-ink-400 hover:text-ink">
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </label>
  );
}

export function Segmented<T extends string>({ value, onChange, options, label }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode; count?: number }[]; label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-xl bg-ink-100 p-1">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
          className={clsx('flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors sm:px-3.5',
            value === o.value ? 'bg-white text-ink shadow-panel' : 'text-ink-500 hover:text-ink')}>
          {o.label}
          {o.count !== undefined && (
            <span className={clsx('num rounded-md px-1.5 text-xs', value === o.value ? 'bg-ink-100 text-ink-700' : 'text-ink-400')}>{o.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <Inbox className="h-8 w-8 text-ink-300" />
      <p className="mt-3 font-semibold text-ink">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-ink-500">{children}</p>}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <div role="alert" className="panel flex flex-col items-start gap-3 border-l-4 border-lost p-5 sm:flex-row sm:items-center">
      <AlertTriangle className="h-5 w-5 shrink-0 text-lost" />
      <div className="flex-1">
        <p className="font-semibold">Data tidak dapat dimuat</p>
        <p className="text-sm text-ink-500">{error.message}. Pastikan server API berjalan, lalu muat ulang.</p>
      </div>
      {onRetry && <button className="btn-ghost ring-1 ring-ink-200" onClick={onRetry}>Muat ulang</button>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('skeleton', className)} />;
}

/** Batang horizontal sederhana (tanpa library chart) — tajam & ringan. */
export function BarRow({ label, value, max, color = 'bg-ink', suffix, title }: {
  label: ReactNode; value: number; max: number; color?: string; suffix?: ReactNode; title?: string;
}) {
  const pct = max > 0 ? Math.max(2, (value / max) * 100) : 0;
  return (
    <div className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 py-1.5" title={title}>
      <div className="truncate text-sm text-ink-700">{label}</div>
      <div className="h-2 rounded-full bg-ink-100">
        <div className={clsx('rail-fill h-2 rounded-full', color)} style={{ width: `${pct}%` }} />
      </div>
      <div className="num min-w-[2.5rem] text-right text-sm font-semibold">{suffix ?? value}</div>
    </div>
  );
}
