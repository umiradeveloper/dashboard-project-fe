'use client';
import clsx from 'clsx';
import { AlertTriangle, Check, CheckCircle2, Copy, MessageCircle, Phone } from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import { Empty, ErrorState, PageHeader, SearchBox, Segmented, Skeleton, WilayahDot } from '@/components/ui';
import { qs, RecapData, RecapRow, useApi } from '@/lib/api';
import { rupiahFull, rupiahShort, tgl } from '@/lib/format';

type W = 'ALL' | 'W1' | 'W2';
const WL = { W1: 'Wilayah 1', W2: 'Wilayah 2' } as const;

export default function RekapitulasiPage() {
  const [w, setW] = useState<W>('ALL');
  const [search, setSearch] = useState('');
  const q = useDeferredValue(search.trim());
  const { data, error, mutate } = useApi<RecapData>(`/api/rekapitulasi${qs({ wilayah: w === 'ALL' ? undefined : w, search: q || undefined })}`);
  const { data: all } = useApi<RecapData>('/api/rekapitulasi'); // angka utama tidak ikut filter

  const pct = all?.modalPct ?? 30;
  const shown = data ? data.groups.reduce((s, g) => s + g.rows.length, 0) + data.ungrouped.length : 0;

  return (
    <>
      <PageHeader title="Rekapitulasi proyek"
        actions={
          <Segmented<W> label="Wilayah" value={w} onChange={setW}
            options={[
              { value: 'ALL', label: 'Semua', count: all?.projects },
              { value: 'W1', label: <><WilayahDot w="W1" />Wilayah 1</>, count: all?.groups.find((g) => g.wilayah === 'W1')?.projects },
              { value: 'W2', label: <><WilayahDot w="W2" />Wilayah 2</>, count: all?.groups.find((g) => g.wilayah === 'W2')?.projects },
            ]} />
        }>
        {all?.available
          ? <>Isi sheet REKAPITULASI PROYEK{all.asOf ? <>, update {tgl(all.asOf, true)}</> : null}. Modal awal dihitung {pct}% dari nilai proyek.</>
          : 'Isi sheet REKAPITULASI PROYEK: nilai proyek, modal awal dan kontak per proyek.'}
      </PageHeader>

      {error && <ErrorState error={error} onRetry={() => mutate()} />}
      {!all && !error && <Skeleton className="h-64 w-full rounded-2xl" />}

      {all && !all.available && (
        <div className="panel">
          <Empty title="Belum ada data rekapitulasi">
            {all.message ?? `Tab "${all.sheetName}" belum tersinkron.`} Tambahkan tab dengan nama itu di Google Sheet Monitoring Busdev, lalu tekan Sinkronkan sekarang.
          </Empty>
        </div>
      )}

      {all?.available && (
        <>
          <Headline data={all} pct={pct} />

          {all.warnings.length > 0 && (
            <div className="mb-6 rounded-2xl bg-amber-soft px-5 py-4 text-sm text-amber-ink" role="note">
              <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="h-4 w-4" />Perlu dirapikan di sheet</p>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-10">
                {all.warnings.map((x) => <li key={x}>{x}</li>)}
              </ul>
            </div>
          )}

          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <SearchBox value={search} onChange={setSearch} placeholder="Cari proyek, owner, lokasi, kontak" />
            {data && q && <p className="text-sm text-ink-500">{shown} dari {all.projects} proyek</p>}
          </div>

          {data && shown === 0 && <div className="panel"><Empty title="Tidak ada proyek yang cocok">Coba kata kunci lain.</Empty></div>}

          <div className="space-y-6">
            {data?.groups.filter((g) => g.rows.length > 0).map((g) => (
              <section key={g.wilayah} className="panel overflow-hidden">
                <header className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-4">
                  <h2 className="panel-title flex items-center gap-2"><WilayahDot w={g.wilayah} />{WL[g.wilayah]}</h2>
                  <p className="text-sm text-ink-500">{g.projects} proyek{g.noValue ? `, ${g.noValue} belum ada nilai` : ''}</p>
                </header>
                <RecapTable rows={g.rows} wilayah={g.wilayah} pct={pct}
                  max={Math.max(...all.groups.flatMap((x) => x.rows.map((r) => r.nilai ?? 0)), 1)}
                  footer={!q ? { label: `Subtotal ${WL[g.wilayah]}`, nilai: g.computed.nilai, modal: g.computed.modal, matches: g.matches } : undefined} />
              </section>
            ))}
            {data && data.ungrouped.length > 0 && (
              <section className="panel overflow-hidden">
                <header className="px-5 py-4"><h2 className="panel-title">Tanpa wilayah</h2></header>
                <RecapTable rows={data.ungrouped} pct={pct} max={Math.max(...data.ungrouped.map((r) => r.nilai ?? 0), 1)} />
              </section>
            )}
          </div>

          {!q && w === 'ALL' && (
            <section className="panel mt-6 flex flex-col gap-4 bg-ink p-6 text-white ring-0 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-white/60">Total semua wilayah</p>
                <TotalCheck matches={all.total.matches} dark />
              </div>
              <dl className="flex flex-wrap gap-x-10 gap-y-3">
                <div><dt className="text-xs text-white/60">Nilai proyek</dt><dd className="num text-xl font-bold" title={rupiahFull(all.total.computed.nilai)}>{rupiahFull(all.total.computed.nilai)}</dd></div>
                <div><dt className="text-xs text-white/60">Modal awal ({pct}%)</dt><dd className="num text-xl font-bold">{rupiahFull(Math.round(all.total.computed.modal))}</dd></div>
              </dl>
            </section>
          )}
        </>
      )}
    </>
  );
}

function Headline({ data, pct }: { data: RecapData; pct: number }) {
  const total = data.total.computed;
  return (
    <section className="panel mb-6 grid overflow-hidden lg:grid-cols-[1.3fr_1fr]">
      <div className="p-6 sm:p-7">
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-sm text-ink-500">Nilai proyek</p>
            <p className="num mt-1 text-[30px] font-bold leading-none tracking-[-0.01em]" title={rupiahFull(total.nilai)}>{rupiahShort(total.nilai)}</p>
          </div>
          <div>
            <p className="text-sm text-ink-500">Modal awal yang dibutuhkan ({pct}%)</p>
            <p className="num mt-1 text-[30px] font-bold leading-none tracking-[-0.01em] text-amber-ink" title={rupiahFull(Math.round(total.modal))}>{rupiahShort(total.modal)}</p>
          </div>
        </div>
        <div className="mt-6 flex h-3 overflow-hidden rounded-full bg-ink-100" role="img"
          aria-label={data.groups.map((g) => `${WL[g.wilayah]} ${rupiahShort(g.computed.nilai)}`).join(', ')}>
          {data.groups.map((g) => (
            <div key={g.wilayah} className={clsx('rail-fill', g.wilayah === 'W1' ? 'bg-w1' : 'bg-w2')}
              style={{ width: `${total.nilai ? (g.computed.nilai / total.nilai) * 100 : 0}%` }} />
          ))}
        </div>
        <p className="mt-2 text-xs text-ink-500">Porsi nilai proyek per wilayah</p>
      </div>
      <dl className="grid grid-cols-2 border-t border-ink-100 lg:border-l lg:border-t-0">
        {data.groups.map((g, i) => (
          <div key={g.wilayah} className={clsx('p-6', i === 0 && 'border-r border-ink-100')}>
            <dt className="flex items-center gap-2 text-sm text-ink-500"><WilayahDot w={g.wilayah} />{WL[g.wilayah]}</dt>
            <dd className="num mt-1 text-xl font-bold" title={rupiahFull(g.computed.nilai)}>{rupiahShort(g.computed.nilai)}</dd>
            <dd className="num mt-0.5 text-sm text-ink-700">Modal {rupiahShort(g.computed.modal)}</dd>
            <dd className="mt-1.5 text-xs text-ink-400">{g.projects} proyek{g.noValue ? `, ${g.noValue} belum ada nilai` : ''}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function TotalCheck({ matches, dark }: { matches: boolean | null; dark?: boolean }) {
  if (matches === null) return <p className={clsx('text-xs', dark ? 'text-white/50' : 'text-ink-400')}>Tidak ada baris total di sheet</p>;
  return matches ? (
    <p className={clsx('flex items-center gap-1.5 text-xs', dark ? 'text-[#7DD3A8]' : 'text-done')}><CheckCircle2 className="h-3.5 w-3.5" />Cocok dengan angka di sheet</p>
  ) : (
    <p className={clsx('flex items-center gap-1.5 text-xs', dark ? 'text-[#F5A39B]' : 'text-lost')}><AlertTriangle className="h-3.5 w-3.5" />Berbeda dengan angka di sheet</p>
  );
}

function RecapTable({ rows, wilayah, pct, max, footer }: {
  rows: RecapRow[]; wilayah?: 'W1' | 'W2'; pct: number; max: number;
  footer?: { label: string; nilai: number; modal: number; matches: boolean | null };
}) {
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full">
          <thead>
            <tr>
              <th className="th w-12">No</th>
              <th className="th">Proyek</th>
              <th className="th">Lokasi</th>
              <th className="th min-w-[220px] text-right">Nilai proyek</th>
              <th className="th text-right">Modal awal ({pct}%)</th>
              <th className="th">Kontak</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-paper">
                <td className="td num text-ink-400">{r.no ?? ''}</td>
                <td className="td max-w-[320px]">
                  <p className="font-semibold leading-snug">{r.namaProyek}</p>
                  {r.owner && <p className="mt-0.5 text-xs text-ink-500">{r.owner.replace(/\s*;\s*/g, ', ')}</p>}
                </td>
                <td className="td text-ink-700">{r.lokasi ?? <span className="text-ink-400">—</span>}</td>
                <td className="td">
                  {r.nilai ? (
                    <div className="flex items-center justify-end gap-3">
                      <div className="hidden h-1.5 w-24 rounded-full bg-ink-100 lg:block">
                        <div className={clsx('h-1.5 rounded-full', wilayah === 'W2' ? 'bg-w2' : 'bg-w1')} style={{ width: `${Math.max(3, (r.nilai / max) * 100)}%` }} />
                      </div>
                      <span className="num w-24 text-right font-semibold" title={rupiahFull(r.nilai)}>{rupiahShort(r.nilai)}</span>
                    </div>
                  ) : <p className="text-right text-sm text-ink-400">Belum ada nilai</p>}
                </td>
                <td className="td num whitespace-nowrap text-right" title={r.modalAwal ? rupiahFull(Math.round(r.modalAwal)) : undefined}>
                  {r.modalAwal ? rupiahShort(r.modalAwal) : <span className="text-ink-400">—</span>}
                </td>
                <td className="td"><Contact r={r} /></td>
              </tr>
            ))}
          </tbody>
          {footer && (
            <tfoot>
              <tr className="bg-ink-100/50">
                <td className="px-4 py-3" />
                <td className="px-4 py-3 text-sm font-bold" colSpan={2}>{footer.label}<TotalCheck matches={footer.matches} /></td>
                <td className="num px-4 py-3 text-right text-sm font-bold">{rupiahFull(footer.nilai)}</td>
                <td className="num whitespace-nowrap px-4 py-3 text-right text-sm font-bold">{rupiahFull(Math.round(footer.modal))}</td>
                <td className="px-4 py-3" />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Kartu (ponsel) */}
      <ul className="divide-y divide-ink-100 md:hidden">
        {rows.map((r) => (
          <li key={r.id} className="px-4 py-4">
            <div className="flex items-start justify-between gap-3">
              <p className="font-semibold leading-snug">{r.namaProyek}</p>
              <p className="num shrink-0 text-sm font-semibold">{r.nilai ? rupiahShort(r.nilai) : '—'}</p>
            </div>
            <p className="mt-0.5 text-xs text-ink-500">{[r.owner?.replace(/\s*;\s*/g, ', '), r.lokasi].filter(Boolean).join(', ') || 'Owner & lokasi belum diisi'}</p>
            {r.modalAwal ? <p className="num mt-1 text-xs text-ink-700">Modal awal {rupiahShort(r.modalAwal)}</p> : null}
            <div className="mt-2"><Contact r={r} /></div>
          </li>
        ))}
        {footer && (
          <li className="flex items-center justify-between bg-ink-100/50 px-4 py-3 text-sm font-bold">
            <span>{footer.label}</span><span className="num">{rupiahShort(footer.nilai)}</span>
          </li>
        )}
      </ul>
    </>
  );
}

function Contact({ r }: { r: RecapRow }) {
  const [copied, setCopied] = useState(false);
  if (!r.kontakNama && !r.kontakTelepon) return <span className="text-sm text-ink-400">Belum ada kontak</span>;
  const phone = r.kontakTelepon?.split(' ; ')[0];
  const copy = async () => {
    if (!phone) return;
    try { await navigator.clipboard.writeText(phone); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {}
  };
  return (
    <div className="min-w-[170px] text-sm">
      {r.kontakNama && <p className="font-medium">{r.kontakNama}{r.kontakJabatan && <span className="font-normal text-ink-500">, {r.kontakJabatan}</span>}</p>}
      {phone && (
        <p className="mt-0.5 flex items-center gap-1.5 text-ink-700">
          <Phone className="h-3.5 w-3.5 text-ink-400" /><span className="num">{phone}</span>
          <button onClick={copy} className="rounded p-1 text-ink-400 hover:bg-ink-100 hover:text-ink" aria-label={`Salin ${phone}`}>
            {copied ? <Check className="h-3.5 w-3.5 text-done" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
          {r.whatsapp[0] && (
            <a href={`https://wa.me/${r.whatsapp[0]}`} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${r.kontakNama ?? phone}`}
              className="rounded p-1 text-done hover:bg-done-soft"><MessageCircle className="h-3.5 w-3.5" /></a>
          )}
        </p>
      )}
    </div>
  );
}

