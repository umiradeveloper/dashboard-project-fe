import { endSession } from './session';
import useSWR from 'swr';

export type StageKey =
  | 'MEET_UP_1' | 'TERIMA_DATA_PROYEK' | 'SUBMIT_LOI' | 'AANWIJZING' | 'SUBMIT_PENAWARAN'
  | 'KLARIFIKASI_NEGO' | 'LOA' | 'KONTRAK' | 'INVOICE_DP' | 'CAIR_DP';

export const STAGES: { key: StageKey; label: string; short: string }[] = [
  { key: 'MEET_UP_1', label: 'Meet up 1', short: 'Meet up' },
  { key: 'TERIMA_DATA_PROYEK', label: 'Terima Data Proyek', short: 'Data' },
  { key: 'SUBMIT_LOI', label: 'Submit LOI', short: 'LOI' },
  { key: 'AANWIJZING', label: 'Aanwijzing', short: 'Aanwijzing' },
  { key: 'SUBMIT_PENAWARAN', label: 'Submit Penawaran', short: 'Penawaran' },
  { key: 'KLARIFIKASI_NEGO', label: 'Klarifikasi & Nego', short: 'Nego' },
  { key: 'LOA', label: 'LOA', short: 'LOA' },
  { key: 'KONTRAK', label: 'Kontrak', short: 'Kontrak' },
  { key: 'INVOICE_DP', label: 'Invoice DP', short: 'Invoice' },
  { key: 'CAIR_DP', label: 'Cair DP', short: 'Cair DP' },
];

export type Wilayah = 'W1' | 'W2';

export interface Milestone {
  stage: StageKey;
  label: string;
  order: number;
  rawValue: string;
  date: string | null;
  status: 'DONE' | 'SCHEDULED' | 'IN_PROGRESS' | 'LOST' | 'UNKNOWN';
}

export interface Project {
  id: number;
  sheetKey: string;
  wilayah: Wilayah;
  rowNumber: number;
  no: number | null;
  namaProyek: string;
  lokasi: string | null;
  paguRaw: string | null;
  paguMin: number | null;
  paguMax: number | null;
  durasiRaw: string | null;
  durasiBulan: number | null;
  projectStartRaw: string | null;
  projectStart: string | null;
  pic: string | null;
  picList: string[];
  status: 'AKTIF' | 'KALAH';
  stageIndex: number;
  currentStage: StageKey | null;
  currentStageLabel: string;
  progressPct: number;
  nextAgenda: { stage: StageKey; label: string; date: string } | null;
  /** Tahapan berisi "WIP" (sedang berjalan) */
  inProgress: string[];
  milestones: Milestone[];
  syncedAt: string;
}

export interface AgendaItem {
  projectId: number;
  namaProyek: string;
  lokasi: string | null;
  wilayah: Wilayah;
  stage: StageKey;
  label: string;
  date: string;
  status: 'DONE' | 'SCHEDULED';
}

export interface Summary {
  referenceDate: string;
  lastSync: { status: string; finishedAt: string; message: string } | null;
  busdev: {
    totalProjects: number;
    active: number;
    lost: number;
    withPenawaran: number;
    reachedLoa: number;
    inProgress: number;
    perWilayah: { wilayah: Wilayah; projects: number; pipelinePagu: number; sheetTotal: number | null; rekapRows: number; needMeeting: number; paguUnknown: number }[];
    pipelinePagu: number;
    needMeeting: number;
    funnel: { stage: StageKey; label: string; short: string; W1: number; W2: number }[];
    stageDistribution: { stage: string; label: string; total: number }[];
    agenda: AgendaItem[];
    upcoming: number;
    picWorkload: { name: string; total: number; W1: number; W2: number }[];
    topProjects: { namaProyek: string; lokasi: string | null; wilayah: Wilayah; pagu: number }[];
  };
  rekapitulasi: RecapSummary;
  partners: {
    investor: number;
    jo: number;
    inBoth: number;
    withPhone: number;
    bySumber: { name: string; total: number }[];
    byJabatan: { name: string; total: number }[];
    byBidang: { name: string; total: number }[];
  };
}

export interface RekapRow {
  id: number;
  wilayah: Wilayah;
  rowNumber: number;
  no: number | null;
  namaProyek: string;
  lokasi: string | null;
  pagu: number | null;
  keterangan: string | null;
  catatan: string | null;
}

export interface RekapGroup {
  wilayah: Wilayah;
  title: string | null;
  rows: RekapRow[];
  computedTotal: number;
  sheetTotal: number | null;
  totalMatches: boolean | null;
}

export interface Partner {
  id: number;
  type: 'INVESTOR' | 'JO';
  no: number | null;
  nama: string | null;
  displayName: string;
  jabatan: string | null;
  perusahaan: string | null;
  alamat: string | null;
  telepon: string | null;
  teleponList: string[];
  whatsapp: string[];
  email: string | null;
  bidangUsaha: string | null;
  sumber: string | null;
  sumberList: string[];
  keterangan: string | null;
  inBoth: boolean;
}

export interface SyncStatus {
  running: boolean;
  source: string;
  intervalMinutes: number;
  sheets: {
    key: string;
    label: string;
    sheetName: string;
    workbook: string;
    kind: string;
    spreadsheetId: string | null;
    rowCount: number;
    /** tab disembunyikan di Google Sheets */
    hidden?: boolean;
    lastSyncedAt: string | null;
    lastStatus: 'SUCCESS' | 'FAILED' | 'PARTIAL' | 'RUNNING' | null;
    lastError: string | null;
  }[];
}

export interface SyncLog {
  id: number;
  trigger: string;
  status: 'SUCCESS' | 'FAILED' | 'PARTIAL' | 'RUNNING';
  startedAt: string;
  finishedAt: string | null;
  durationMs: number | null;
  message: string | null;
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Sesi habis / belum login → kembali ke halaman login, lalu ke halaman semula setelah masuk. */
/** Sesi tidak berlaku lagi → hapus cookie, beri tahu tab lain, pindah ke halaman Masuk. */
export function redirectToLogin() {
  void endSession('expired');
}

export async function fetcher<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: 'no-store', credentials: 'same-origin' });
  if (res.status === 401) redirectToLogin();
  if (!res.ok) {
    let msg = `Permintaan gagal (${res.status})`;
    try {
      const body = await res.json();
      msg = body.message || msg;
    } catch {}
    throw new ApiError(res.status, msg);
  }
  return res.json();
}

export function useApi<T>(url: string | null) {
  return useSWR<T>(url, fetcher, { revalidateOnFocus: true, keepPreviousData: true });
}

export function qs(params: Record<string, string | undefined | null>): string {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v && p.set(k, v));
  const s = p.toString();
  return s ? `?${s}` : '';
}

/** Kirim data (POST/PATCH) dan kembalikan JSON; error membawa pesan dari server. */
export async function send<T>(url: string, method: 'POST' | 'PATCH', body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: 'same-origin',
  });
  const data = await res.json().catch(() => ({}));
  // 401 di halaman login = password salah, bukan sesi habis
  if (res.status === 401 && url !== '/api/auth/login') redirectToLogin();
  if (!res.ok) {
    const m = Array.isArray(data.message) ? data.message.join(', ') : data.message;
    throw new ApiError(res.status, m || `Permintaan gagal (${res.status})`);
  }
  return data as T;
}

export interface AppUser {
  id: number;
  email: string;
  name: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface RecapSummary {
  available: boolean;
  asOf: string | null;
  modalPct: number | null;
  projects: number;
  noValue: number;
  nilai: number;
  modal: number;
  perWilayah: { wilayah: Wilayah; projects: number; nilai: number; modal: number }[];
}

export interface RecapRow {
  id: number;
  wilayah: Wilayah | null;
  rowNumber: number;
  no: number | null;
  namaProyek: string;
  owner: string | null;
  lokasi: string | null;
  nilai: number | null;
  modalAwal: number | null;
  kontakRaw: string | null;
  kontakNama: string | null;
  kontakJabatan: string | null;
  kontakTelepon: string | null;
  whatsapp: string[];
}

export interface RecapAmount {
  nilai: number | null;
  modal: number | null;
}

export interface RecapData {
  available: boolean;
  status: string | null;
  message: string | null;
  title: string | null;
  sheetName: string;
  asOf: string | null;
  modalPct: number | null;
  lastSyncedAt: string | null;
  projects: number;
  noValue: number;
  groups: {
    wilayah: Wilayah;
    projects: number;
    noValue: number;
    rows: RecapRow[];
    computed: { nilai: number; modal: number };
    sheet: RecapAmount | null;
    matches: boolean | null;
  }[];
  ungrouped: RecapRow[];
  total: { computed: { nilai: number; modal: number }; sheet: RecapAmount | null; matches: boolean | null };
  warnings: string[];
}
