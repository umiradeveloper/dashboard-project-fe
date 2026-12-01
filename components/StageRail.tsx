'use client';
import clsx from 'clsx';
import { Milestone, STAGES } from '@/lib/api';
import { tgl } from '@/lib/format';

/**
 * Rel 10 tahapan (Meet up 1 → Cair DP). Tiap patok:
 *  hijau  = sudah terjadi · amber = terjadwal · abu bergaris = "?" · kosong = belum
 */
export function StageRail({ milestones, stageIndex, wilayah, compact = false }: {
  milestones: Milestone[]; stageIndex: number; wilayah: 'W1' | 'W2'; compact?: boolean;
}) {
  const byStage = new Map(milestones.map((m) => [m.stage, m]));
  const fillColor = wilayah === 'W1' ? 'bg-w1' : 'bg-w2';
  return (
    <div className={clsx('relative', compact ? 'w-[220px]' : 'w-full')}>
      <div className="absolute left-[5%] right-[5%] top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-ink-100" />
      {stageIndex > 0 && (
        <div className={clsx('rail-fill absolute left-[5%] top-1/2 h-[3px] -translate-y-1/2 rounded-full', fillColor)}
          style={{ width: `${((stageIndex - 1) / (STAGES.length - 1)) * 90}%` }} />
      )}
      <ol className="relative grid grid-cols-10">
        {STAGES.map((s, i) => {
          const m = byStage.get(s.key);
          const tip = m ? `${s.label}: ${m.date ? tgl(m.date, true) : m.rawValue}${m.status === 'SCHEDULED' ? ' (terjadwal)' : m.status === 'UNKNOWN' ? ' (belum pasti)' : ''}` : `${s.label}: belum`;
          return (
            <li key={s.key} className="flex justify-center" title={tip}>
              <span className="sr-only">{tip}</span>
              <span aria-hidden className={clsx('block rounded-full border-2',
                compact ? 'h-3 w-3' : 'h-4 w-4',
                m?.status === 'DONE' && 'border-done bg-done',
                m?.status === 'SCHEDULED' && 'border-amber bg-amber-soft',
                m?.status === 'UNKNOWN' && 'border-dashed border-ink-300 bg-ink-100',
                !m && (i < stageIndex ? 'border-ink-300 bg-white' : 'border-ink-200 bg-white'),
              )} />
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function RailLegend() {
  const item = (cls: string, label: string) => (
    <span className="flex items-center gap-1.5"><span className={clsx('h-3 w-3 rounded-full border-2', cls)} />{label}</span>
  );
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-500">
      {item('border-done bg-done', 'Sudah')}
      {item('border-amber bg-amber-soft', 'Terjadwal')}
      {item('border-dashed border-ink-300 bg-ink-100', 'Belum pasti (?)')}
      {item('border-ink-200 bg-white', 'Belum')}
    </div>
  );
}
