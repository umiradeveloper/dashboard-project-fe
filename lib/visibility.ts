'use client';

import { SyncStatus, useApi } from './api';

/**
 * Menu yang bersumber dari tab Google Sheets. Menu disembunyikan bila SEMUA tab sumbernya
 * sedang disembunyikan (hidden) di spreadsheet — mis. BD1 & BD2 untuk Proyek Busdev.
 * Datanya tetap disinkronkan, jadi begitu tab dimunculkan lagi & disinkronkan, menu kembali.
 */
export const MENU_SOURCES: Record<string, string[]> = {
  '/busdev': ['BD1', 'BD2'],
  '/rekap': ['REKAP1', 'REKAP2'],
  '/rekapitulasi': ['REKAPITULASI'],
  '/mitra': ['INV', 'JO'],
};

export function menuForPath(path: string): string | null {
  return Object.keys(MENU_SOURCES).find((href) => path === href || path.startsWith(`${href}/`)) ?? null;
}

export function useHiddenMenus(enabled = true) {
  const { data } = useApi<SyncStatus>(enabled ? '/api/sync/status' : null);
  const sheets = data?.sheets ?? [];
  /** Nama tab sumber menu ini, bila semuanya tersembunyi; null bila menu tampil. */
  const hiddenTabs = (href: string): string[] | null => {
    const keys = MENU_SOURCES[href];
    if (!keys || !data) return null; // belum dimuat → jangan sembunyikan apa pun
    const src = keys.map((k) => sheets.find((s) => s.key === k));
    if (!src.every((s) => s?.hidden)) return null;
    return src.map((s) => s!.sheetName);
  };
  return { ready: !!data, isHidden: (href: string) => hiddenTabs(href) !== null, hiddenTabs };
}
