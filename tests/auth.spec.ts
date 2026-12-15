/**
 * Pengujian UI login, keluar, ganti password dan kelola pengguna.
 * Butuh akun uji (lihat tests/auth.setup.ts) — dibuat dengan: npm run user:create di backend.
 */
import { expect, test } from '@playwright/test';
import { ADMIN } from './test-account';

const shot = (name: string) => `test-results/screens/${name}.png`;
const anon = { storageState: { cookies: [], origins: [] } };

test.describe('Tanpa login', () => {
  test.use(anon);

  test('UI-09 halaman dashboard dialihkan ke login, lalu kembali ke halaman tujuan', async ({ page }, info) => {
    await page.goto('/rekap');
    await expect(page).toHaveURL(/\/login\?next=%2Frekap/);
    await expect(page.getByRole('heading', { name: 'Masuk' })).toBeVisible();
    await page.screenshot({ path: shot(`08-login-${info.project.name}`) });
    await page.getByLabel('Email').fill(ADMIN.email);
    await page.getByLabel('Password', { exact: true }).fill(ADMIN.password);
    await page.getByRole('button', { name: 'Masuk' }).click();
    await expect(page).toHaveURL(/\/rekap$/);
    await expect(page.getByText('Cocok dengan total di sheet').first()).toBeVisible();
  });

  test('UI-10 password salah menampilkan pesan, tetap di halaman login', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(`salah-${Date.now()}-${test.info().project.name}@umira.co.id`);
    await page.getByLabel('Password', { exact: true }).fill('Keliru12345');
    await page.getByRole('button', { name: 'Masuk' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Email atau password salah.' })).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test('UI-11 kolom kosong ditolak tanpa memanggil server; tombol tampilkan password', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Masuk' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Isi email dan password.' })).toBeVisible();
    const pw = page.getByLabel('Password', { exact: true });
    await pw.fill('Rahasia123');
    await expect(pw).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Tampilkan password' }).click();
    await expect(pw).toHaveAttribute('type', 'text');
  });

  test('UI-12 tujuan di luar aplikasi diabaikan (tidak ada open redirect)', async ({ page }) => {
    await page.goto('/login?next=//contoh-situs-lain.com');
    await page.getByLabel('Email').fill(ADMIN.email);
    await page.getByLabel('Password', { exact: true }).fill(ADMIN.password);
    await page.getByRole('button', { name: 'Masuk' }).click();
    await expect(page).toHaveURL('http://localhost:3000/');
  });
});

test.describe('Sudah login', () => {
  test('UI-13 nama pengguna tampil; keluar kembali ke login dan sesi berakhir', async ({ page, browser, isMobile }) => {
    // sesi tersendiri agar sesi bersama pengujian lain tidak ikut keluar
    const ctx = await browser.newContext(anon);
    const p = await ctx.newPage();
    if (isMobile) await p.setViewportSize({ width: 412, height: 915 });
    await p.goto('/login');
    await p.getByLabel('Email').fill(ADMIN.email);
    await p.getByLabel('Password', { exact: true }).fill(ADMIN.password);
    await p.getByRole('button', { name: 'Masuk' }).click();
    if (isMobile) await p.getByRole('button', { name: 'Buka menu' }).click();
    await expect(p.getByText('Admin Umira').locator('visible=true')).toBeVisible();
    await p.getByRole('button', { name: 'Keluar' }).locator('visible=true').click();
    await expect(p).toHaveURL(/\/login/);
    await p.goto('/busdev');
    await expect(p).toHaveURL(/\/login\?next=%2Fbusdev/);
    await ctx.close();
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('44 proyek'); // sesi lain tetap
  });

  test('UI-14 tambah pengguna, nonaktifkan, aktifkan, reset password', async ({ page, isMobile }, info) => {
    test.skip(isMobile, 'kelola pengguna diuji di desktop');
    const email = `ui-${Date.now()}@umira.co.id`;
    await page.goto('/pengguna');
    await page.getByRole('button', { name: 'Tambah pengguna' }).click();
    const dlg = page.getByRole('dialog');
    await dlg.getByRole('button', { name: 'Tambah pengguna' }).click();
    await expect(dlg.getByRole('alert').filter({ hasText: 'Nama minimal 2 karakter.' })).toBeVisible();
    await dlg.getByLabel('Nama').fill('Sari Pengujian');
    await dlg.getByLabel('Email').fill(email);
    await dlg.getByLabel('Password awal', { exact: true }).fill('Awal2026x');
    await page.screenshot({ path: shot(`10-tambah-pengguna-${info.project.name}`) });
    await dlg.getByRole('button', { name: 'Tambah pengguna' }).click();
    await expect(page.getByRole('status')).toContainText(`Akun ${email} dibuat`);
    const row = page.getByRole('row', { name: new RegExp(email) });
    await expect(row.getByText('Aktif', { exact: true })).toBeVisible();
    await row.getByRole('button', { name: 'Nonaktifkan' }).click();
    await expect(row.getByText('Nonaktif', { exact: true })).toBeVisible();
    await row.getByRole('button', { name: 'Aktifkan' }).click();
    await expect(row.getByText('Aktif', { exact: true })).toBeVisible();
    await row.getByRole('button', { name: 'Reset password' }).click();
    await page.getByRole('dialog').getByLabel('Password baru', { exact: true }).fill('Reset2026y');
    await page.getByRole('dialog').getByRole('button', { name: 'Reset password' }).click();
    await expect(page.getByRole('status')).toContainText('Password Sari Pengujian di-reset');
    await page.screenshot({ path: shot(`09-pengguna-${info.project.name}`), fullPage: true });
  });

  test('UI-15 ganti password: validasi & berhasil (akun khusus)', async ({ browser, isMobile }, info) => {
    test.skip(isMobile, 'diuji di desktop');
    // buat akun khusus lewat API dengan sesi admin
    const admin = await browser.newContext({ storageState: 'test-results/.auth/admin.json' });
    const email = `ganti-${Date.now()}@umira.co.id`;
    const created = await admin.request.post('/api/users', { data: { name: 'Uji Ganti', email, password: 'Lama2026x' } });
    expect(created.status()).toBe(201);
    await admin.close();

    const ctx = await browser.newContext({ ...anon, viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage();
    await p.goto('/login?next=%2Fakun');
    await p.getByLabel('Email').fill(email);
    await p.getByLabel('Password', { exact: true }).fill('Lama2026x');
    await p.getByRole('button', { name: 'Masuk' }).click();
    await expect(p.getByRole('heading', { name: 'Akun saya' })).toBeVisible();
    await p.getByLabel('Password saat ini', { exact: true }).fill('Lama2026x');
    await p.getByLabel('Password baru', { exact: true }).fill('Baru2026x');
    await p.getByLabel('Ulangi password baru', { exact: true }).fill('Beda2026x');
    await p.getByRole('button', { name: 'Ganti password' }).click();
    await expect(p.getByRole('alert').filter({ hasText: 'Konfirmasi password baru tidak sama.' })).toBeVisible();
    await p.getByLabel('Password saat ini', { exact: true }).fill('Salah2026x');
    await p.getByLabel('Ulangi password baru', { exact: true }).fill('Baru2026x');
    await p.getByRole('button', { name: 'Ganti password' }).click();
    await expect(p.getByRole('alert').filter({ hasText: 'Password saat ini salah.' })).toBeVisible();
    await p.getByLabel('Password saat ini', { exact: true }).fill('Lama2026x');
    await p.getByLabel('Password baru', { exact: true }).fill('Baru2026x');
    await p.getByLabel('Ulangi password baru', { exact: true }).fill('Baru2026x');
    await p.getByRole('button', { name: 'Ganti password' }).click();
    await expect(p.getByRole('status')).toContainText('Password diganti');
    await p.screenshot({ path: shot(`11-akun-${info.project.name}`) });
    await p.goto('/'); // sesi ini tetap berlaku
    await expect(p.getByRole('heading', { level: 1 })).toContainText('proyek');
    await ctx.close();
  });
});
