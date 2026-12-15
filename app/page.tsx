'use client';
import clsx from 'clsx';
import Link from 'next/link';
import { ReactNode, useMemo, useState } from 'react';
import { ProjectDrawer } from '@/components/ProjectDrawer';
import { BarRow, ErrorState, Panel, Skeleton, WilayahDot } from '@/components/ui';
import { AgendaItem, Project, RecapSummary, Summary, fetcher, useApi } from '@/lib/api';
import { daysBetween, hari, relativeDay, rupiahShort, tgl } from '@/lib/format';
import { useHiddenMenus } from '@/lib/visibility';

/** Tautan ke menu lain; bila menu itu disembunyikan (tab sheet-nya hidden), tampil sebagai teks biasa. */
function MenuLink({ href, className, children, keepContent }: { href: string; className?: string; children: ReactNode; keepContent?: boolean }) {
  const { isHidden } = useHiddenMenus();
  if (isHidden(href.split('?')[0])) return keepContent ? <div className="rounded-xl p-1 -m-1">{children}</div> : null;
  return <Link href={href} className={className}>{children}</Link>;
}

export default function OverviewPage() {
  const { data, error, mutate } = useApi<Summary>('/api/dashboard/summary');
  const [project, setProject] = useState<Project | null>(null);
  const open = async (id: number) => setProject(await fetcher<Project>(`/api/busdev/${id}`));

  if (error) return <ErrorState error={error} onRetry={() => mutate()} />;
  if (!data) return <OverviewSkeleton />;
  const b = data.busdev;
  const w1 = b.perWilayah.find((w) => w.wilayah === 'W1')!;
  const w2 = b.perWilayah.find((w) => w.wilayah === 'W2')!;

  return (
    <>
      <header className="mb-7">
        <p className="text-sm text-ink-500">Data per {tgl(data.referenceDate, true)}</p>
        <h1 className="mt-1 max-w-3xl text-[28px] font-bold leading-[1.2] tracking-[-0.015em] sm:text-[32px]">
          {b.totalProjects} proyek sedang dikejar tim Busdev, dengan nilai pagu {rupiahShort(b.pipelinePagu)}.
        </h1>
      </header>

      {/* Nilai pipeline per wilayah */}
      <section className="panel mb-6 grid gap-0 overflow-hidden lg:grid-cols-[1.35fr_1fr]">
        <div className="p-6 sm:p-7">
          <h2 className="panel-title">Nilai pipeline per wilayah</h2>
          <p className="panel-sub mt-0.5">Jumlah pagu dari sheet Rekap Busdev — sama dengan baris Total di Google Sheets.</p>
          <div className="mt-6 flex h-4 overflow-hidden rounded-full bg-ink-100" role="img"
            aria-label={`Wilayah 1 ${rupiahShort(w1.pipelinePagu)}, Wilayah 2 ${rupiahShort(w2.pipelinePagu)}`}>
            <div className="rail-fill bg-w1" style={{ width: `${(w1.pipelinePagu / b.pipelinePagu) * 100}%` }} />
            <div className="rail-fill bg-w2" style={{ width: `${(w2.pipelinePagu / b.pipelinePagu) * 100}%`, animationDelay: '120ms' }} />
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            {[w1, w2].map((w) => (
              <MenuLink key={w.wilayah} href={`/busdev?wilayah=${w.wilayah}`} className="group rounded-xl p-1 -m-1" keepContent>
                <p className="flex items-center gap-2 text-sm font-medium text-ink-500">
                  <WilayahDot w={w.wilayah} />{w.wilayah === 'W1' ? 'Wilayah 1' : 'Wilayah 2'}
                </p>
                <p className="num mt-1 text-[26px] font-bold tracking-[-0.01em] group-hover:underline decoration-2 underline-offset-4">{rupiahShort(w.pipelinePagu)}</p>
                <p className="mt-0.5 text-sm text-ink-500">
                  {w.projects} proyek, {w.paguUnknown} belum ada nilai pagu
                </p>
              </MenuLink>
            ))}
          </div>
        </div>
        <dl className="grid grid-cols-2 border-t border-ink-100 lg:border-l lg:border-t-0">
          {[
            { k: 'Proyek aktif', v: b.active, n: b.lost ? `${b.lost} proyek kalah tender` : 'Tidak ada yang kalah' },
            { k: 'Sudah submit penawaran', v: b.withPenawaran, n: `dari ${b.totalProjects} proyek` },
            { k: 'Agenda terjadwal', v: b.upcoming, n: 'tanggal tahapan ke depan', tone: 'amber' },
            { k: 'Tahap sedang berjalan', v: b.inProgress, n: 'proyek bertanda WIP di sheet' },
          ].map((x, i) => (
            <div key={x.k} className={clsx('p-6', i % 2 === 0 && 'border-r border-ink-100', i < 2 && 'border-b border-ink-100')}>
              <dt className="text-sm text-ink-500">{x.k}</dt>
              <dd className={clsx('num mt-1 text-[28px] font-bold leading-none', x.tone === 'amber' && 'text-amber-ink')}>{x.v}</dd>
              <dd className="mt-1.5 text-xs text-ink-400">{x.n}</dd>
            </div>
          ))}
        </dl>
      </section>

      {data.rekapitulasi.available && <RecapStrip r={data.rekapitulasi} />}

      <div className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
        <AgendaPanel items={b.agenda} refDate={data.referenceDate} onOpen={open} />
        <FunnelPanel funnel={b.funnel} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2 2xl:grid-cols-3">
        <Panel title="Pagu terbesar" sub="Delapan proyek dengan nilai tertinggi di Rekap">
          <ol className="divide-y divide-ink-100">
            {b.topProjects.map((p, i) => (
              <li key={p.namaProyek} className="flex items-center gap-3 py-2.5">
                <span className="num w-5 text-sm text-ink-400">{i + 1}</span>
                <WilayahDot w={p.wilayah} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium" title={p.namaProyek}>{p.namaProyek}</p>
                  <p className="truncate text-xs text-ink-500">{p.lokasi}</p>
                </div>
                <span className="num text-sm font-semibold">{rupiahShort(p.pagu)}</span>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel title="Beban PIC" sub="Jumlah proyek yang dipegang tiap PIC (satu proyek bisa beberapa PIC)">
          {b.picWorkload.map((p) => (
            <BarRow key={p.name} label={p.name} value={p.total} max={b.picWorkload[0].total}
              color={p.W1 >= p.W2 ? 'bg-w1' : 'bg-w2'} title={`Wilayah 1: ${p.W1} · Wilayah 2: ${p.W2}`} />
          ))}
        </Panel>

        <Panel title="Jaringan investor & JO" sub="Dari sheet INV dan JO"
          action={<MenuLink href="/mitra" className="text-sm font-semibold text-w1 hover:underline">Lihat kontak</MenuLink>}
          className="lg:col-span-2 2xl:col-span-1">
          <div className="grid grid-cols-3 gap-4 border-b border-ink-100 pb-4">
            <Stat label="Investor" value={data.partners.investor} />
            <Stat label="Mitra JO" value={data.partners.jo} />
            <Stat label="Di keduanya" value={data.partners.inBoth} />
          </div>
          <p className="mt-4 text-sm font-medium text-ink-700">Sumber kontak terbanyak</p>
          <div className="mt-1">
            {data.partners.bySumber.slice(0, 5).map((s) => (
              <BarRow key={s.name} label={s.name} value={s.total} max={data.partners.bySumber[0].total} color="bg-ink-500" />
            ))}
          </div>
        </Panel>
      </div>

      <ProjectDrawer project={project} onClose={() => setProject(null)} />
    </>
  );
}

function RecapStrip({ r }: { r: RecapSummary }) {
  const pct = r.modalPct ?? 30;
  return (
    <section className="panel mb-6 flex flex-col gap-5 p-6 lg:flex-row lg:items-center">
      <div className="lg:w-64">
        <h2 className="panel-title">Rekapitulasi proyek</h2>
        <p className="panel-sub mt-0.5">{r.asOf ? `Update ${tgl(r.asOf, true)}` : 'Sheet REKAPITULASI PROYEK'}</p>
        <MenuLink href="/rekapitulasi" className="mt-2 inline-block text-sm font-semibold text-w1 hover:underline">Buka rekapitulasi</MenuLink>
      </div>
      <dl className="grid flex-1 grid-cols-2 gap-5 sm:grid-cols-4">
        <div>
          <dt className="text-sm text-ink-500">Nilai proyek</dt>
          <dd className="num mt-1 text-2xl font-bold">{rupiahShort(r.nilai)}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-500">Modal awal ({pct}%)</dt>
          <dd className="num mt-1 text-2xl font-bold text-amber-ink">{rupiahShort(r.modal)}</dd>
        </div>
        {r.perWilayah.map((w) => (
          <div key={w.wilayah}>
            <dt className="flex items-center gap-2 text-sm text-ink-500"><WilayahDot w={w.wilayah} />{w.wilayah === 'W1' ? 'Wilayah 1' : 'Wilayah 2'}</dt>
            <dd className="num mt-1 text-lg font-semibold">{rupiahShort(w.nilai)}</dd>
            <dd className="text-xs text-ink-400">{w.projects} proyek</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="num text-2xl font-bold">{value}</p>
      <p className="text-xs text-ink-500">{label}</p>
    </div>
  );
}

function AgendaPanel({ items, refDate, onOpen }: { items: AgendaItem[]; refDate: string; onOpen: (id: number) => void }) {
  const [range, setRange] = useState<14 | 30>(14);
  const groups = useMemo(() => {
    const upcoming = items.filter((a) => a.status === 'SCHEDULED' && daysBetween(refDate, a.date) <= range);
    const map = new Map<string, AgendaItem[]>();
    upcoming.forEach((a) => map.set(a.date, [...(map.get(a.date) || []), a]));
    return [...map.entries()];
  }, [items, refDate, range]);
  const total = groups.reduce((s, [, xs]) => s + xs.length, 0);

  return (
    <Panel title="Agenda tahapan" sub={`${total} jadwal dalam ${range} hari ke depan`} bodyClass="pt-4"
      action={
        <div className="flex rounded-lg bg-ink-100 p-0.5 text-xs font-semibold">
          {([14, 30] as const).map((r) => (
            <button key={r} onClick={() => setRange(r)} aria-pressed={range === r}
              className={clsx('rounded-md px-2.5 py-1', range === r ? 'bg-white shadow-panel' : 'text-ink-500')}>{r} hari</button>
          ))}
        </div>
      }>
      {groups.length === 0 ? (
        <p className="py-10 text-center text-sm text-ink-500">Belum ada tanggal tahapan terjadwal di rentang ini.</p>
      ) : (
        <ol className="max-h-[460px] space-y-4 overflow-y-auto pr-1">
          {groups.map(([date, xs]) => (
            <li key={date} className="grid grid-cols-[64px_1fr] gap-3">
              <div className="pt-1 text-center">
                <p className="text-xs text-ink-500">{hari(date)}</p>
                <p className="num text-xl font-bold leading-tight">{tgl(date).split(' ')[0]}</p>
                <p className="text-xs text-ink-500">{tgl(date).split(' ')[1]}</p>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-medium text-amber-ink">{relativeDay(refDate, date)}</p>
                {xs.map((a) => (
                  <button key={`${a.projectId}-${a.stage}`} onClick={() => onOpen(a.projectId)}
                    className="flex w-full items-start gap-3 rounded-xl bg-amber-soft/60 px-3.5 py-2.5 text-left ring-1 ring-amber/25 hover:ring-amber/60">
                    <WilayahDot w={a.wilayah} className="mt-1.5" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{a.label}</span>
                      <span className="block truncate text-sm text-ink-700" title={a.namaProyek}>{a.namaProyek}</span>
                      {a.lokasi && <span className="block text-xs text-ink-500">{a.lokasi}</span>}
                    </span>
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

function FunnelPanel({ funnel }: { funnel: Summary['busdev']['funnel'] }) {
  const max = Math.max(...funnel.map((f) => Math.max(f.W1, f.W2)), 1);
  return (
    <Panel title="Corong tahapan tender" sub="Jumlah proyek yang sudah melewati tiap tahap">
      <div className="mb-3 flex gap-4 text-xs text-ink-500">
        <span className="flex items-center gap-1.5"><WilayahDot w="W1" />Wilayah 1</span>
        <span className="flex items-center gap-1.5"><WilayahDot w="W2" />Wilayah 2</span>
      </div>
      <ol className="space-y-2.5">
        {funnel.map((f, i) => (
          <li key={f.stage} className="grid grid-cols-[1.5rem_minmax(0,8.5rem)_1fr] items-center gap-3">
            <span className="num text-xs text-ink-400">{i + 1}</span>
            <span className="truncate text-sm text-ink-700">{f.label}</span>
            <div className="space-y-1">
              {(['W1', 'W2'] as const).map((w) => (
                <div key={w} className="flex items-center gap-2">
                  <div className="h-2 flex-1 rounded-full bg-ink-100">
                    {f[w] > 0 && <div className={clsx('rail-fill h-2 rounded-full', w === 'W1' ? 'bg-w1' : 'bg-w2')} style={{ width: `${(f[w] / max) * 100}%`, animationDelay: `${i * 40}ms` }} />}
                  </div>
                  <span className="num w-5 text-right text-xs font-semibold">{f[w]}</span>
                </div>
              ))}
            </div>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

function OverviewSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat ringkasan">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="mt-3 h-9 w-[min(640px,100%)]" />
      <Skeleton className="mt-7 h-56 w-full rounded-2xl" />
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Skeleton className="h-96 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    </div>
  );
}
