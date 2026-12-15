'use client';
import clsx from 'clsx';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { useState } from 'react';
import { ErrorState, PageHeader, Segmented, Skeleton, WilayahDot } from '@/components/ui';
import { RekapGroup, useApi } from '@/lib/api';
import { rupiahFull, rupiahShort } from '@/lib/format';

type W = 'ALL' | 'W1' | 'W2';

export default function RekapPage() {
  const { data, error, mutate } = useApi<{ groups: RekapGroup[] }>('/api/rekap');
  const [w, setW] = useState<W>('ALL');
  const [status, setStatus] = useState('');

  const groups = data?.groups.filter((g) => w === 'ALL' || g.wilayah === w) ?? [];
  const grand = data?.groups.reduce((s, g) => s + g.computedTotal, 0) ?? 0;
  const statuses = [...new Set((data?.groups ?? []).flatMap((g) => g.rows.map((r) => r.keterangan).filter((x): x is string => !!x)))].sort((a, b) => a.localeCompare(b));

  return (
    <>
      <PageHeader title="Rekap pagu Busdev"
        actions={
          <Segmented<W> label="Wilayah" value={w} onChange={setW}
            options={[{ value: 'ALL', label: 'Semua' }, { value: 'W1', label: 'Wilayah 1' }, { value: 'W2', label: 'Wilayah 2' }]} />
        }>
        Isi sheet Rekap Busdev 1 dan 2. Total dihitung ulang dan dicocokkan dengan baris Total di sheet.
      </PageHeader>

      {error && <ErrorState error={error} onRetry={() => mutate()} />}
      {!data && !error && <Skeleton className="h-96 w-full rounded-2xl" />}

      {data && (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            {data.groups.map((g) => (
              <div key={g.wilayah} className="panel p-5">
                <p className="flex items-center gap-2 text-sm text-ink-500"><WilayahDot w={g.wilayah} />{g.wilayah === 'W1' ? 'Wilayah 1' : 'Wilayah 2'}</p>
                <p className="num mt-1 text-2xl font-bold" title={rupiahFull(g.computedTotal)}>{rupiahShort(g.computedTotal)}</p>
                <TotalCheck g={g} />
              </div>
            ))}
            <div className="panel bg-ink p-5 text-white ring-0">
              <p className="text-sm text-white/60">Total kedua wilayah</p>
              <p className="num mt-1 text-2xl font-bold" title={rupiahFull(grand)}>{rupiahShort(grand)}</p>
              <p className="num mt-2 text-xs text-white/60">{rupiahFull(grand)}</p>
            </div>
          </div>

          <div className="mb-4 flex flex-wrap items-center gap-3">
            <select className="select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter status">
              <option value="">Semua status</option>
              {statuses.map((x) => <option key={x} value={x}>{x}</option>)}
              <option value="__none">Belum ada status</option>
            </select>
            {status && <button className="btn-ghost text-w1" onClick={() => setStatus('')}>Hapus filter</button>}
          </div>

          <div className="space-y-6">
            {groups.map((g) => {
              const rows = g.rows.filter((r) => !status || (status === '__none' ? !r.keterangan : r.keterangan === status));
              const max = Math.max(...g.rows.map((r) => r.pagu || 0), 1);
              return (
                <section key={g.wilayah} className="panel overflow-hidden">
                  <header className="flex items-center justify-between px-5 py-4">
                    <h2 className="panel-title flex items-center gap-2"><WilayahDot w={g.wilayah} />{g.title ?? `Rekap Wilayah ${g.wilayah.slice(1)}`}</h2>
                    <span className="text-sm text-ink-500">{rows.length} proyek</span>
                  </header>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr>
                          <th className="th w-12">No</th>
                          <th className="th">Nama proyek</th>
                          <th className="th">Lokasi</th>
                          <th className="th min-w-[260px] text-right">Pagu</th>
                          <th className="th">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((r) => (
                          <tr key={r.id} className="hover:bg-paper">
                            <td className="td num text-ink-400">{r.no ?? ''}</td>
                            <td className="td font-medium">{r.namaProyek}</td>
                            <td className="td text-ink-700">{r.lokasi ?? '—'}</td>
                            <td className="td">
                              <div className="flex items-center justify-end gap-3">
                                {r.pagu ? (
                                  <>
                                    <div className="hidden h-1.5 w-28 rounded-full bg-ink-100 sm:block">
                                      <div className={clsx('h-1.5 rounded-full', g.wilayah === 'W1' ? 'bg-w1' : 'bg-w2')} style={{ width: `${Math.max(3, (r.pagu / max) * 100)}%` }} />
                                    </div>
                                    <span className="num w-24 text-right font-semibold" title={rupiahFull(r.pagu)}>{rupiahShort(r.pagu)}</span>
                                  </>
                                ) : <span className="w-24 text-right text-ink-400">Belum ada</span>}
                              </div>
                            </td>
                            <td className="td">
                              {r.keterangan && <span className="chip bg-amber-soft text-amber-ink">{r.keterangan}</span>}
                              {r.catatan && <p className="mt-1 text-xs text-ink-500">{r.catatan}</p>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="bg-ink-100/50">
                          <td className="px-4 py-3" />
                          <td className="px-4 py-3 text-sm font-bold" colSpan={2}>Total</td>
                          <td className="num px-4 py-3 text-right text-sm font-bold">{rupiahFull(g.computedTotal)}</td>
                          <td className="px-4 py-3"><TotalCheck g={g} inline /></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}

function TotalCheck({ g, inline }: { g: RekapGroup; inline?: boolean }) {
  if (g.totalMatches == null) return <p className="mt-2 text-xs text-ink-400">Baris Total tidak ditemukan di sheet</p>;
  return g.totalMatches ? (
    <p className={clsx('flex items-center gap-1.5 text-xs text-done', !inline && 'mt-2')}>
      <CheckCircle2 className="h-3.5 w-3.5" />Cocok dengan total di sheet
    </p>
  ) : (
    <p className={clsx('flex items-center gap-1.5 text-xs text-lost', !inline && 'mt-2')}>
      <AlertTriangle className="h-3.5 w-3.5" />Total di sheet {rupiahShort(g.sheetTotal)} berbeda
    </p>
  );
}
