'use client';
import clsx from 'clsx';
import { CalendarClock, CheckCircle2, CircleDashed, CircleDot, CircleHelp, CircleX, MapPin, Users, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Project, STAGES } from '@/lib/api';
import { bulanTahun, rupiahFull, rupiahShort, tgl } from '@/lib/format';
import { WilayahBadge } from './ui';

export function ProjectDrawer({ project, onClose }: { project: Project | null; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!project) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [project, onClose]);
  if (!project) return null;
  const p = project;
  const byStage = new Map(p.milestones.map((m) => [m.stage, m]));
  const pagu =
    p.paguMin == null ? 'Belum diketahui'
      : p.paguMin === p.paguMax ? rupiahShort(p.paguMin)
      : `${rupiahShort(p.paguMin)} – ${rupiahShort(p.paguMax)}`;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <button className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]" aria-label="Tutup detail" onClick={onClose} />
      <aside className="drawer-in relative flex h-full w-full max-w-[520px] flex-col overflow-y-auto bg-white shadow-drawer">
        <header className="sticky top-0 z-10 border-b border-ink-100 bg-white/95 px-6 py-5 backdrop-blur">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <WilayahBadge w={p.wilayah} />
                {p.status === 'KALAH' && <span className="chip bg-lost-soft text-lost">Kalah</span>}
                <span className="text-xs text-ink-400">Baris {p.rowNumber} di sheet {p.sheetKey}</span>
              </div>
              <h2 id="drawer-title" className="mt-2 text-xl font-bold leading-snug">{p.namaProyek}</h2>
              {p.lokasi && <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-500"><MapPin className="h-4 w-4" />{p.lokasi}</p>}
            </div>
            <button ref={closeRef} onClick={onClose} className="rounded-lg p-2 text-ink-500 hover:bg-ink-100" aria-label="Tutup">
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <dl className="grid grid-cols-2 gap-px bg-ink-100">
          {[
            ['Pagu', <span key="p" title={p.paguMin ? rupiahFull(p.paguMin) : undefined}>{pagu}</span>, p.paguRaw && p.paguRaw !== '?' ? `Tertulis: ${p.paguRaw}` : null],
            ['Durasi', p.durasiBulan ? `${p.durasiBulan} bulan` : 'Belum diketahui', null],
            ['Mulai proyek', p.projectStart ? bulanTahun(p.projectStart) : 'Belum diketahui', null],
            ['Tahap terakhir', p.currentStageLabel, p.inProgress.length ? `${p.stageIndex} dari 10 tahap, sedang berjalan: ${p.inProgress.join(', ')}` : `${p.stageIndex} dari 10 tahap`],
          ].map(([k, v, note]) => (
            <div key={k as string} className="bg-white px-6 py-4">
              <dt className="text-xs text-ink-500">{k}</dt>
              <dd className="mt-1 font-semibold">{v}</dd>
              {note && <dd className="mt-0.5 text-xs text-ink-400">{note}</dd>}
            </div>
          ))}
        </dl>

        {p.picList.length > 0 && (
          <div className="border-b border-ink-100 px-6 py-4">
            <p className="flex items-center gap-1.5 text-xs text-ink-500"><Users className="h-3.5 w-3.5" />PIC</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {p.picList.map((n) => <span key={n} className="chip bg-ink-100 text-ink-700">{n}</span>)}
            </div>
          </div>
        )}

        <div className="px-6 py-5">
          <h3 className="font-semibold">Perjalanan tender</h3>
          <ol className="mt-4">
            {STAGES.map((s, i) => {
              const m = byStage.get(s.key);
              const Icon = !m ? CircleDashed
                : { DONE: CheckCircle2, SCHEDULED: CalendarClock, IN_PROGRESS: CircleDot, LOST: CircleX, UNKNOWN: CircleHelp }[m.status];
              const last = i === STAGES.length - 1;
              return (
                <li key={s.key} className="relative flex gap-4 pb-5">
                  {!last && <span aria-hidden className={clsx('absolute left-[11px] top-7 h-[calc(100%-1.25rem)] w-0.5', m?.status === 'DONE' ? 'bg-done/40' : 'bg-ink-100')} />}
                  <Icon className={clsx('relative h-6 w-6 shrink-0',
                    !m && 'text-ink-200', m?.status === 'DONE' && 'text-done', m?.status === 'SCHEDULED' && 'text-amber', m?.status === 'UNKNOWN' && 'text-ink-400',
                    m?.status === 'IN_PROGRESS' && (p.wilayah === 'W1' ? 'text-w1' : 'text-w2'), m?.status === 'LOST' && 'text-lost')} />
                  <div className="min-w-0 flex-1 pt-0.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className={clsx('text-sm font-semibold', !m && 'text-ink-400')}>{s.label}</p>
                      {m?.date && <p className="num shrink-0 text-sm font-medium">{tgl(m.date, true)}</p>}
                    </div>
                    {m && (
                      <p className="mt-0.5 text-xs text-ink-500">
                        {m.status === 'SCHEDULED' && 'Terjadwal'}
                        {m.status === 'UNKNOWN' && 'Belum pasti — tertulis "?" di sheet'}
                        {m.status === 'IN_PROGRESS' && 'Sedang berjalan — tertulis "WIP" di sheet'}
                        {m.status === 'LOST' && `Gugur di tahap ini — tertulis "${m.rawValue}" di sheet`}
                        {m.status === 'DONE' && (m.date ? 'Selesai' : `Selesai — tertulis "${m.rawValue}"`)}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </aside>
    </div>
  );
}
