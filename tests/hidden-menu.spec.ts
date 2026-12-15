/**
 * Tab disembunyikan di Google Sheets → menu dashboard ikut disembunyikan.
 * Status hidden per tab dibaca backend saat sinkronisasi (diuji di backend: RK-08, UT gateway);
 * di sini status itu disimulasikan pada jawaban /api/sync/status agar data uji tetap sama.
 */
import { expect, Page, test } from '@playwright/test';

async function hideTabs(page: Page, keys: string[]) {
  await page.route('**/api/sync/status', async (route) => {
    const res = await route.fetch();
    const body = await res.json();
    body.sheets = body.sheets.map((s: { key: string }) => ({ ...s, hidden: keys.includes(s.key) }));
    await route.fulfill({ response: res, json: body });
  });
}

async function openMenu(page: Page, isMobile: boolean) {
  if (isMobile) await page.getByRole('button', { name: 'Buka menu' }).click();
  return page.getByRole('navigation', { name: 'Navigasi utama' }).locator('visible=true');
}

test('UI-25 tab BD1, BD2, Rekap Busdev 1 & 2 disembunyikan → menu Proyek Busdev & Rekap Pagu hilang', async ({ page, isMobile }, info) => {
  await hideTabs(page, ['BD1', 'BD2', 'REKAP1', 'REKAP2']);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const nav = await openMenu(page, isMobile);
  await expect(nav.getByRole('link', { name: 'Rekapitulasi Proyek' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Investor & JO' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Proyek Busdev' })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: 'Rekap Pagu' })).toHaveCount(0);
  await page.screenshot({ path: `test-results/screens/13-menu-tersembunyi-${info.project.name}.png` });
  if (isMobile) await page.getByRole('button', { name: 'Tutup menu' }).click();

  // Ringkasan: angka wilayah tetap tampil, tapi bukan tautan ke halaman yang disembunyikan
  await expect(page.locator('a[href^="/busdev"]')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Buka rekapitulasi' })).toBeVisible();

  // dibuka lewat alamat langsung → penjelasan, bukan data
  await page.goto('/busdev');
  await expect(page.getByRole('heading', { name: 'Halaman ini sedang disembunyikan' })).toBeVisible();
  await expect(page.getByText('Tab "BD1" dan "BD2" disembunyikan di Google Sheets')).toBeVisible();
  await page.goto('/rekap');
  await expect(page.getByText('Tab "Rekap Busdev 1" dan "Rekap Busdev 2" disembunyikan')).toBeVisible();
  await page.getByRole('link', { name: 'Kembali ke Ringkasan' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('UI-26 hanya sebagian tab yang disembunyikan (BD1 saja) → menu tetap tampil', async ({ page, isMobile }) => {
  await hideTabs(page, ['BD1', 'INV']);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const nav = await openMenu(page, isMobile);
  await expect(nav.getByRole('link', { name: 'Proyek Busdev' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Investor & JO' })).toBeVisible();
  await expect(nav.getByRole('link')).toHaveCount(7);
});

test('UI-27 halaman Sinkronisasi menandai tab yang disembunyikan', async ({ page, isMobile }) => {
  test.skip(isMobile, 'diuji di desktop');
  await hideTabs(page, ['REKAPITULASI']);
  await page.goto('/sinkronisasi');
  const row = page.getByRole('listitem').filter({ hasText: 'Rekapitulasi Proyek' });
  await expect(row.getByText('Disembunyikan di Google Sheets')).toBeVisible();
  await expect(page.getByText('Disembunyikan di Google Sheets')).toHaveCount(1);
  await expect(page.getByRole('navigation', { name: 'Navigasi utama' }).getByRole('link', { name: 'Rekapitulasi Proyek' })).toHaveCount(0);
});
