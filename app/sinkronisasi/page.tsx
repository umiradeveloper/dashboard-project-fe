'use client';
import clsx from 'clsx';
import { AlertTriangle, CheckCircle2, Clock, EyeOff, FileSpreadsheet } from 'lucide-react';
import { ErrorState, PageHeader, Panel, Skeleton } from '@/components/ui';
import { SyncLog, SyncStatus, useApi } from '@/lib/api';
import { waktuLalu } from '@/lib/format';

const STATUS: Record<string, { label: string; cls: string }> = {
  SUCCESS: { label: 'Berhasil', cls: 'bg-done-soft text-done' },
  PARTIAL: { label: 'Sebagian', cls: 'bg-amber-soft text-amber-ink' },
  FAILED: { label: 'Gagal', cls: 'bg-lost-soft text-lost' },
  RUNNING: { label: 'Berjalan', cls: 'bg-w1-soft text-w1' },
};

function fmt(iso: string) {
  return new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function SyncPage() {
  const { data, error, mutate } = useApi<SyncStatus>('/api/sync/status');
  const { data: logs } = useApi<SyncLog[]>('/api/sync/logs');
  const workbooks = [
    { key: 'busdev', label: 'Monitoring Busdev' },
    { key: 'investor', label: 'Monitoring Investor' },
  ];

  return (
    <>
      <PageHeader title="Sinkronisasi Google Sheets">
        Dashboard membaca Google Sheets lewat Google Sheets API (akses baca saja), lalu menyimpannya di MySQL.
        Ubah data di Google Sheets, kemudian tekan Sinkronkan sekarang.
      </PageHeader>
      {error && <ErrorState error={error} onRetry={() => mutate()} />}
      {!data && !error && <Skeleton className="h-80 w-full rounded-2xl" />}

      {data && (
        <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
          <div className="space-y-6">
            <div className="panel flex flex-wrap gap-x-8 gap-y-3 p-5 text-sm">
              <p><span className="text-ink-500">Sumber data</span><br /><span className="font-semibold">{data.source === 'google' ? 'Google Sheets API' : 'File Excel lokal (mode offline)'}</span></p>
              <p><span className="text-ink-500">Sinkron otomatis</span><br /><span className="font-semibold">{data.intervalMinutes ? `Tiap ${data.intervalMinutes} menit` : 'Nonaktif'}</span></p>
              <p><span className="text-ink-500">Status</span><br /><span className="font-semibold">{data.running ? 'Sedang berjalan' : 'Siap'}</span></p>
            </div>
            {workbooks.map((wb) => (
              <Panel key={wb.key} title={wb.label}
                sub={data.sheets.find((s) => s.workbook === wb.key)?.spreadsheetId ?? 'Spreadsheet ID belum diatur'} bodyClass="pt-3">
                <ul className="divide-y divide-ink-100">
                  {data.sheets.filter((s) => s.workbook === wb.key).map((s) => (
                    <li key={s.key} className="flex items-start gap-3 py-3">
                      <FileSpreadsheet className="mt-0.5 h-5 w-5 text-done" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{s.label} <span className="font-normal text-ink-500">— tab &ldquo;{s.sheetName}&rdquo;</span></p>
                        <p className="text-sm text-ink-500">{s.rowCount} baris, diperbarui {waktuLalu(s.lastSyncedAt)}</p>
                        {s.hidden && <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-500"><EyeOff className="h-4 w-4 shrink-0" />Disembunyikan di Google Sheets</p>}
                        {s.lastError && <p className="mt-1 flex items-start gap-1.5 text-sm text-lost"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{s.lastError}</p>}
                      </div>
                      {s.lastStatus && <span className={clsx('chip', STATUS[s.lastStatus].cls)}>{STATUS[s.lastStatus].label}</span>}
                    </li>
                  ))}
                </ul>
              </Panel>
            ))}
          </div>

          <Panel title="Riwayat sinkronisasi" sub="20 proses terakhir">
            <ol className="space-y-3">
              {logs?.map((l) => (
                <li key={l.id} className="flex items-start gap-3">
                  {l.status === 'SUCCESS' ? <CheckCircle2 className="mt-0.5 h-4 w-4 text-done" />
                    : l.status === 'RUNNING' ? <Clock className="mt-0.5 h-4 w-4 text-w1" />
                    : <AlertTriangle className={clsx('mt-0.5 h-4 w-4', l.status === 'FAILED' ? 'text-lost' : 'text-amber')} />}
                  <div className="flex-1">
                    <p className="text-sm font-medium">{l.message ?? STATUS[l.status].label}</p>
                    <p className="text-xs text-ink-500">
                      {fmt(l.startedAt)}, {l.trigger === 'MANUAL' ? 'manual' : l.trigger === 'SCHEDULE' ? 'otomatis' : 'terminal'}
                      {l.durationMs != null ? `, ${l.durationMs} ms` : ''}
                    </p>
                  </div>
                </li>
              ))}
              {logs?.length === 0 && <p className="text-sm text-ink-500">Belum pernah sinkronisasi.</p>}
            </ol>
          </Panel>
        </div>
      )}
    </>
  );
}
