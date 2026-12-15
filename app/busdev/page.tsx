'use client';
import clsx from 'clsx';
import { CalendarClock } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useDeferredValue, useMemo, useState } from 'react';
import { ProjectDrawer } from '@/components/ProjectDrawer';
import { RailLegend, StageRail } from '@/components/StageRail';
import { Empty, ErrorState, PageHeader, SearchBox, Segmented, Skeleton, WilayahDot } from '@/components/ui';
import { Project, STAGES, Summary, useApi } from '@/lib/api';
import { relativeDay, rupiahShort, tgl } from '@/lib/format';

type W = 'ALL' | 'W1' | 'W2';

export default function BusdevPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <BusdevInner />
    </Suspense>
  );
}

function BusdevInner() {
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const wilayah = (params.get('wilayah') as W) || 'ALL';
  const [search, setSearch] = useState('');
  const [stage, setStage] = useState('');
  const [pic, setPic] = useState('');
  const [sort, setSort] = useState<'sheet' | 'pagu' | 'progress' | 'agenda'>('sheet');
  const [selected, setSelected] = useState<Project | null>(null);
  const q = useDeferredValue(search);

  const { data, error, mutate, isLoading } = useApi<Project[]>('/api/busdev');
  const { data: pics } = useApi<string[]>('/api/busdev/pics');
  const { data: summary } = useApi<Summary>('/api/dashboard/summary');

  const setWilayah = (w: W) => router.replace(w === 'ALL' ? path : `${path}?wilayah=${w}`, { scroll: false });

  const rows = useMemo(() => {
    if (!data) return [];
    const needle = q.trim().toLowerCase();
    let r = data.filter((p) =>
      (wilayah === 'ALL' || p.wilayah === wilayah) &&
      (!needle || [p.namaProyek, p.lokasi, p.pic].some((x) => x?.toLowerCase().includes(needle))) &&
      (!stage || (stage === 'NONE' ? p.stageIndex === 0 : p.currentStage === stage)) &&
      (!pic || p.picList.some((x) => x.toLowerCase() === pic.toLowerCase())));
    if (sort === 'pagu') r = [...r].sort((a, b) => (b.paguMax ?? -1) - (a.paguMax ?? -1));
    if (sort === 'progress') r = [...r].sort((a, b) => b.stageIndex - a.stageIndex);
    if (sort === 'agenda') r = [...r].sort((a, b) => (a.nextAgenda?.date ?? '9999').localeCompare(b.nextAgenda?.date ?? '9999'));
    return r;
  }, [data, wilayah, q, stage, pic, sort]);

  const count = (w: W) => data?.filter((p) => w === 'ALL' || p.wilayah === w).length;
  const refDate = summary?.referenceDate ?? new Date().toISOString().slice(0, 10);
  const filtered = !!(q || stage || pic);

  return (
    <>
      <PageHeader title="Proyek Busdev & tender"
        actions={
          <Segmented<W> label="Wilayah" value={wilayah} onChange={setWilayah}
            options={[
              { value: 'ALL', label: 'Semua', count: count('ALL') },
              { value: 'W1', label: <><WilayahDot w="W1" />Wilayah 1</>, count: count('W1') },
              { value: 'W2', label: <><WilayahDot w="W2" />Wilayah 2</>, count: count('W2') },
            ]} />
        }>
        Isi sheet BD1 dan BD2. Klik proyek untuk melihat seluruh tahapannya.
      </PageHeader>

      <div className="panel">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <SearchBox value={search} onChange={setSearch} placeholder="Cari proyek, lokasi, atau PIC" />
            <select className="select" value={stage} onChange={(e) => setStage(e.target.value)} aria-label="Filter tahap terakhir">
              <option value="">Semua tahap</option>
              <option value="NONE">Belum ada progres</option>
              {STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
            <select className="select" value={pic} onChange={(e) => setPic(e.target.value)} aria-label="Filter PIC">
              <option value="">Semua PIC</option>
              {pics?.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <select className="select" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Urutkan">
              <option value="sheet">Urutan sheet</option>
              <option value="pagu">Pagu terbesar</option>
              <option value="progress">Tahap terjauh</option>
              <option value="agenda">Agenda terdekat</option>
            </select>
            {filtered && (
              <button className="btn-ghost text-w1" onClick={() => { setSearch(''); setStage(''); setPic(''); }}>Hapus filter</button>
            )}
          </div>
          <RailLegend />
        </div>

        {error ? (
          <div className="p-4"><ErrorState error={error} onRetry={() => mutate()} /></div>
        ) : isLoading && !data ? (
          <div className="space-y-3 p-5">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
        ) : rows.length === 0 ? (
          <Empty title={filtered ? 'Tidak ada proyek yang cocok' : 'Belum ada data proyek'}>
            {filtered ? 'Coba kata kunci lain atau hapus filter.' : 'Jalankan sinkronisasi untuk menarik data dari Google Sheets.'}
          </Empty>
        ) : (
          <>
            {/* Tabel (desktop) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th w-12">No</th>
                    <th className="th">Proyek</th>
                    <th className="th text-right">Pagu</th>
                    <th className="th">PIC</th>
                    <th className="th min-w-[240px]">
                      <span className="block">Tahapan (1 Meet up → 10 Cair DP)</span>
                    </th>
                    <th className="th">Agenda berikutnya</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => (
                    <tr key={p.id} onClick={() => setSelected(p)} tabIndex={0}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(p); } }}
                      className={clsx('cursor-pointer hover:bg-paper focus:bg-paper', p.status === 'KALAH' && 'opacity-60')}>
                      <td className="td num text-ink-400">
                        <span className="flex items-center gap-2"><WilayahDot w={p.wilayah} />{p.no}</span>
                      </td>
                      <td className="td max-w-[340px]">
                        <p className="font-semibold leading-snug">{p.namaProyek}</p>
                        <p className="mt-0.5 text-xs text-ink-500">
                          {p.lokasi ?? 'Lokasi belum diisi'}
                          {p.durasiBulan ? `, ${p.durasiBulan} bulan` : ''}
                        </p>
                        {p.status === 'KALAH' && <span className="chip mt-1 bg-lost-soft text-lost">Kalah</span>}
                      </td>
                      <td className="td num whitespace-nowrap text-right font-semibold">
                        {p.paguMin == null ? <span className="font-normal text-ink-400">?</span>
                          : p.paguMin === p.paguMax ? rupiahShort(p.paguMin)
                          : <span title={`Tertulis: ${p.paguRaw}`}>{rupiahShort(p.paguMin)}–{rupiahShort(p.paguMax).replace('Rp ', '')}</span>}
                      </td>
                      <td className="td max-w-[180px] text-ink-700">{p.picList.join(', ') || <span className="text-ink-400">—</span>}</td>
                      <td className="td">
                        <StageRail milestones={p.milestones} stageIndex={p.stageIndex} wilayah={p.wilayah} compact />
                        <p className="mt-1.5 text-xs text-ink-500">
                          {p.currentStageLabel}
                          {p.inProgress.length > 0 && <span className={clsx('font-medium', p.wilayah === 'W1' ? 'text-w1' : 'text-w2')}>, sedang {p.inProgress.join(', ')}</span>}
                        </p>
                      </td>
                      <td className="td whitespace-nowrap">
                        {p.nextAgenda ? (
                          <span className="inline-flex items-start gap-2">
                            <CalendarClock className="mt-0.5 h-4 w-4 text-amber" />
                            <span>
                              <span className="block text-sm font-medium">{p.nextAgenda.label}</span>
                              <span className="block text-xs text-ink-500">{tgl(p.nextAgenda.date)}, {relativeDay(refDate, p.nextAgenda.date)}</span>
                            </span>
                          </span>
                        ) : <span className="text-sm text-ink-400">Belum dijadwalkan</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Kartu (mobile) */}
            <ul className="divide-y divide-ink-100 md:hidden">
              {rows.map((p) => (
                <li key={p.id}>
                  <button className="w-full px-4 py-4 text-left" onClick={() => setSelected(p)}>
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-semibold leading-snug"><WilayahDot w={p.wilayah} className="mr-2" />{p.namaProyek}</p>
                      <p className="num shrink-0 text-sm font-semibold">{p.paguMin ? rupiahShort(p.paguMin) : '?'}</p>
                    </div>
                    <p className="mt-0.5 text-xs text-ink-500">{p.lokasi}</p>
                    <div className="mt-3"><StageRail milestones={p.milestones} stageIndex={p.stageIndex} wilayah={p.wilayah} /></div>
                    <p className="mt-2 text-xs text-ink-500">
                      {p.currentStageLabel}{p.nextAgenda ? `. Berikutnya: ${p.nextAgenda.label}, ${tgl(p.nextAgenda.date)}` : ''}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
            <p className="border-t border-ink-100 px-5 py-3 text-xs text-ink-500">Menampilkan {rows.length} dari {data?.length} proyek</p>
          </>
        )}
      </div>

      <ProjectDrawer project={selected} onClose={() => setSelected(null)} />
    </>
  );
}
