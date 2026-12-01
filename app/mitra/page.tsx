'use client';
import clsx from 'clsx';
import { Building2, Check, Copy, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { Empty, ErrorState, PageHeader, SearchBox, Segmented, Skeleton } from '@/components/ui';
import { Partner, useApi } from '@/lib/api';

type T = 'INVESTOR' | 'JO';

export default function MitraPage() {
  const { data, error, mutate } = useApi<Partner[]>('/api/partners');
  const [type, setType] = useState<T>('INVESTOR');
  const [search, setSearch] = useState('');
  const [sumber, setSumber] = useState('');
  const [jabatan, setJabatan] = useState('');
  const q = useDeferredValue(search);

  const ofType = useMemo(() => data?.filter((p) => p.type === type) ?? [], [data, type]);
  const sumberOpts = useMemo(() => [...new Set(ofType.flatMap((p) => p.sumberList))].sort(), [ofType]);
  const jabatanOpts = useMemo(() => [...new Set(ofType.map((p) => p.jabatan?.split(',')[0].trim()).filter(Boolean) as string[])].sort(), [ofType]);

  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    return ofType.filter((p) =>
      (!n || [p.nama, p.perusahaan, p.alamat, p.bidangUsaha, p.jabatan, p.keterangan].some((x) => x?.toLowerCase().includes(n))) &&
      (!sumber || p.sumberList.includes(sumber)) &&
      (!jabatan || p.jabatan?.toLowerCase().startsWith(jabatan.toLowerCase())));
  }, [ofType, q, sumber, jabatan]);

  const filtered = !!(q || sumber || jabatan);

  return (
    <>
      <PageHeader title="Investor & mitra JO"
        actions={
          <Segmented<T> label="Jenis kontak" value={type} onChange={(v) => { setType(v); setSumber(''); setJabatan(''); }}
            options={[
              { value: 'INVESTOR', label: 'Investor', count: data?.filter((p) => p.type === 'INVESTOR').length },
              { value: 'JO', label: 'Mitra JO', count: data?.filter((p) => p.type === 'JO').length },
            ]} />
        }>
        Isi sheet INV dan JO. Nomor seluler bisa langsung dibuka di WhatsApp.
      </PageHeader>

      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <SearchBox value={search} onChange={setSearch} placeholder="Cari nama, perusahaan, kota, bidang" />
        <select className="select" value={sumber} onChange={(e) => setSumber(e.target.value)} aria-label="Filter sumber">
          <option value="">Semua sumber</option>
          {sumberOpts.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="select" value={jabatan} onChange={(e) => setJabatan(e.target.value)} aria-label="Filter jabatan">
          <option value="">Semua jabatan</option>
          {jabatanOpts.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        {filtered && <button className="btn-ghost text-w1" onClick={() => { setSearch(''); setSumber(''); setJabatan(''); }}>Hapus filter</button>}
        <span className="text-sm text-ink-500 sm:ml-auto">{rows.length} kontak</span>
      </div>

      {error && <ErrorState error={error} onRetry={() => mutate()} />}
      {!data && !error && (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-48 rounded-2xl" />)}</div>
      )}
      {data && rows.length === 0 && (
        <div className="panel"><Empty title="Tidak ada kontak yang cocok">Coba kata kunci lain atau hapus filter.</Empty></div>
      )}

      <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {rows.map((p) => <ContactCard key={p.id} p={p} />)}
      </ul>
    </>
  );
}

function initials(s: string) {
  return s.replace(/^(PT\.?|CV\.?)\s+/i, '').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}

function ContactCard({ p }: { p: Partner }) {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (v: string) => {
    try { await navigator.clipboard.writeText(v); setCopied(v); setTimeout(() => setCopied(null), 1500); } catch {}
  };
  const isCompany = !p.nama;
  return (
    <li className="panel flex flex-col p-5">
      <div className="flex items-start gap-3.5">
        <span className={clsx('grid h-11 w-11 shrink-0 place-items-center rounded-xl text-sm font-bold',
          p.type === 'INVESTOR' ? 'bg-w1-soft text-w1' : 'bg-w2-soft text-w2')}>
          {isCompany ? <Building2 className="h-5 w-5" /> : initials(p.displayName)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-snug">{p.displayName}</p>
          <p className="text-sm text-ink-500">
            {[p.jabatan, !isCompany && p.perusahaan].filter(Boolean).join(', ') || 'Jabatan belum diisi'}
          </p>
        </div>
        <span className="num text-xs text-ink-300">#{p.no}</span>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {p.bidangUsaha && <span className="chip bg-ink-100 text-ink-700">{p.bidangUsaha}</span>}
        {p.inBoth && <span className="chip bg-done-soft text-done">Juga tercatat di {p.type === 'JO' ? 'Investor' : 'JO'}</span>}
      </div>
      {p.keterangan && <p className="mt-3 rounded-lg bg-amber-soft px-3 py-2 text-sm text-amber-ink">{p.keterangan}</p>}

      <dl className="mb-5 mt-4 space-y-2 text-sm">
        {p.alamat && <div className="flex items-center gap-2 text-ink-700"><MapPin className="h-4 w-4 text-ink-400" /><dd>{p.alamat}</dd></div>}
        {p.email && <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-ink-400" /><a href={`mailto:${p.email}`} className="text-w1 hover:underline">{p.email}</a></div>}
        {p.teleponList.map((t) => (
          <div key={t} className="flex items-center gap-2">
            <Phone className="h-4 w-4 text-ink-400" />
            <span className="num">{t}</span>
            <button onClick={() => copy(t)} className="rounded p-1 text-ink-400 hover:bg-ink-100 hover:text-ink" aria-label={`Salin ${t}`}>
              {copied === t ? <Check className="h-3.5 w-3.5 text-done" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>
        ))}
        {!p.teleponList.length && !p.email && <p className="text-ink-400">Kontak belum diisi</p>}
      </dl>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-ink-100 pt-4">
        <p className="text-xs text-ink-500">Sumber: <span className="font-medium text-ink-700">{p.sumberList.join(', ') || '—'}</span></p>
        {p.whatsapp[0] && (
          <a href={`https://wa.me/${p.whatsapp[0]}`} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-done px-3 py-1.5 text-xs font-semibold text-white hover:bg-done/90">
            <MessageCircle className="h-3.5 w-3.5" />WhatsApp
          </a>
        )}
      </div>
    </li>
  );
}
