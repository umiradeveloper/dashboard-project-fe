/**
 * Pengujian antarmuka (UAT otomatis) — membutuhkan backend + frontend berjalan
 * dengan data hasil sinkronisasi file sumber (REFERENCE_DATE=2026-11-27).
 */
import { expect, test } from '@playwright/test';

const shot = (name: string) => `test-results/screens/${name}.png`;

test.describe('Ringkasan', () => {
  test('UI-01 menampilkan total proyek & nilai pipeline sesuai sheet', async ({ page }, info) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('40 proyek');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Rp 3,4 T');
    await expect(page.getByText('Rp 692,8 M')).toBeVisible();
    await expect(page.getByText('Rp 2,71 T')).toBeVisible();
    await page.waitForTimeout(800);
    await page.screenshot({ path: shot(`01-ringkasan-${info.project.name}`), fullPage: true });
  });

  test('UI-02 klik agenda membuka detail proyek', async ({ page }, info) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Aanwijzing.*Adisumarmo/ }).first().click();
    const dlg = page.getByRole('dialog');
    await expect(dlg).toContainText('Perbaikan Fasilitas Sisi darat & udara Adisumarmo');
    await expect(dlg).toContainText('Tertulis: 12,6M!2,1M');
    await page.waitForTimeout(400);
    await page.screenshot({ path: shot(`02-detail-proyek-${info.project.name}`) });
    await page.keyboard.press('Escape');
    await expect(dlg).toBeHidden();
  });
});

test.describe('Proyek Busdev', () => {
  test('UI-03 filter wilayah, pencarian dan tahap', async ({ page, isMobile }, info) => {
    await page.goto('/busdev');
    await expect(page.getByText('Menampilkan 40 dari 40 proyek')).toBeVisible();
    await page.getByRole('tab', { name: /Wilayah 2/ }).click();
    await expect(page).toHaveURL(/wilayah=W2/);
    await expect(page.getByText('Menampilkan 23 dari 40 proyek')).toBeVisible();
    await page.waitForTimeout(600);
    await page.screenshot({ path: shot(`03-busdev-w2-${info.project.name}`), fullPage: !isMobile });
    await page.getByRole('tab', { name: /Semua/ }).click();
    await page.getByPlaceholder('Cari proyek, lokasi, atau PIC').fill('ITDC');
    await expect(page.getByText('Menampilkan 3 dari 40 proyek')).toBeVisible();
    await page.getByRole('button', { name: 'Hapus filter' }).click();
    await page.getByLabel('Filter tahap terakhir').selectOption('SUBMIT_PENAWARAN');
    await expect(page.getByText(/Menampilkan \d+ dari 40 proyek/)).toBeVisible();
  });

  test('UI-04 pencarian tanpa hasil menampilkan pesan yang jelas', async ({ page }) => {
    await page.goto('/busdev');
    await page.getByPlaceholder('Cari proyek, lokasi, atau PIC').fill('zzz-tidak-ada');
    await expect(page.getByText('Tidak ada proyek yang cocok')).toBeVisible();
  });
});

test.describe('Rekap', () => {
  test('UI-05 total rekap cocok dengan sheet', async ({ page }, info) => {
    await page.goto('/rekap');
    await expect(page.getByText('Cocok dengan total di sheet').first()).toBeVisible();
    await expect(page.getByText('Rp 692.819.000.000').first()).toBeVisible();
    await page.getByLabel('Tampilkan hanya yang perlu bertemu PIC').check();
    await expect(page.getByText('3 proyek')).toBeVisible();
    await expect(page.getByText('8 proyek')).toBeVisible();
    await page.getByLabel('Tampilkan hanya yang perlu bertemu PIC').uncheck();
    await page.screenshot({ path: shot(`04-rekap-${info.project.name}`), fullPage: true });
  });
});

test.describe('Investor & JO', () => {
  test('UI-06 tab investor/JO, filter sumber dan tautan WhatsApp', async ({ page }, info) => {
    await page.goto('/mitra');
    await expect(page.getByText('35 kontak')).toBeVisible();
    await page.screenshot({ path: shot(`05-investor-${info.project.name}`) });
    await page.getByLabel('Filter sumber').selectOption('Yuwono');
    await expect(page.getByText('13 kontak')).toBeVisible();
    await page.getByRole('tab', { name: /Mitra JO/ }).click();
    await expect(page.getByText('20 kontak')).toBeVisible();
    const wa = page.getByRole('link', { name: 'WhatsApp' }).first();
    await expect(wa).toHaveAttribute('href', /^https:\/\/wa\.me\/62\d+$/);
    await page.screenshot({ path: shot(`06-jo-${info.project.name}`) });
  });
});

test.describe('Sinkronisasi', () => {
  test('UI-07 status 6 sheet & tombol sinkronkan', async ({ page, isMobile }, info) => {
    await page.goto('/sinkronisasi');
    for (const t of ['BD1', 'BD2', 'Rekap Busdev 1', 'Rekap Busdev 2', 'INV', 'JO']) {
      await expect(page.getByText(`tab “${t}”`)).toBeVisible();
    }
    if (isMobile) await page.getByRole('button', { name: 'Buka menu' }).click();
    await page.getByRole('button', { name: 'Sinkronkan sekarang' }).click();
    await expect(page.getByRole('status')).toHaveText('Data terbaru sudah dimuat', { timeout: 15000 });
    await page.screenshot({ path: shot(`07-sinkronisasi-${info.project.name}`), fullPage: !isMobile });
  });
});

test('UI-08 navigasi keyboard: fokus terlihat & Enter membuka detail', async ({ page, isMobile }) => {
  test.skip(isMobile, 'khusus desktop');
  await page.goto('/busdev');
  await expect(page.getByText('Menampilkan 40 dari 40 proyek')).toBeVisible();
  await page.locator('tbody tr').first().focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tutup', exact: true })).toBeFocused();
});
