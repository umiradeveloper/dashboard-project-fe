/**
 * Sesi berakhir / "nyangkut" → pengguna otomatis dikeluarkan ke halaman Masuk.
 * Setiap pengujian memakai akun sendiri agar sesi admin bersama tidak ikut berakhir.
 */
import { Browser, BrowserContext, expect, Page, test } from '@playwright/test';
import { STORAGE } from './test-account';

const anon = { storageState: { cookies: [], origins: [] } };
const PW = 'Sesi2026x';

async function newUser(browser: Browser, tag: string) {
  const admin = await browser.newContext({ storageState: STORAGE });
  const email = `sesi-${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@umira.co.id`;
  const res = await admin.request.post('/api/users', { data: { name: 'Uji Sesi', email, password: PW } });
  expect(res.status()).toBe(201);
  const created = await res.json();
  const user = created.user ?? created;
  return {
    email,
    /** admin menonaktifkan akun ini → semua sesinya langsung tidak berlaku */
    revoke: async () => {
      const r = await admin.request.patch(`/api/users/${user.id}`, { data: { isActive: false } });
      expect(r.ok()).toBeTruthy();
    },
    close: () => admin.close(),
  };
}

async function signIn(ctx: BrowserContext, email: string) {
  const r = await ctx.request.post('/api/auth/login', { data: { email, password: PW } });
  expect(r.ok()).toBeTruthy();
  return r.json() as Promise<{ expiresAt: string; serverTime: string }>;
}

/** buka halaman dan tunggu pemeriksaan sesi pertama selesai (baru setelah itu hitung mundur terpasang) */
async function openAndWatch(page: Page, path: string) {
  const me = page.waitForResponse((r) => r.url().endsWith('/api/auth/me') && r.ok());
  await page.goto(path);
  await me;
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForTimeout(300);
}

async function expectKickedOut(page: Page, ctx: BrowserContext, next?: string) {
  await expect(page).toHaveURL(/\/login\?/, { timeout: 15_000 });
  const url = new URL(page.url());
  expect(url.searchParams.get('expired')).toBe('1');
  if (next) expect(url.searchParams.get('next')).toBe(next);
  await expect(page.getByRole('status').filter({ hasText: 'Sesi Anda sudah berakhir' })).toBeVisible();
  // cookie sesi lama ikut dihapus → tidak bolak-balik antara halaman dan login
  const cookies = await ctx.cookies();
  expect(cookies.find((c) => c.name === 'umira_session')).toBeUndefined();
}

test.use(anon);

test('UI-20 akun dinonaktifkan saat sedang dipakai → pindah halaman langsung ke Masuk', async ({ browser, isMobile }) => {
  const u = await newUser(browser, 'revoke');
  const ctx = await browser.newContext({ ...anon, ...(isMobile ? { viewport: { width: 412, height: 915 } } : {}) });
  const page = await ctx.newPage();
  await signIn(ctx, u.email);
  await page.goto('/busdev');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await u.revoke();
  await page.goto('/rekap'); // cookie masih ada, tapi sudah tidak sah di server
  await expectKickedOut(page, ctx, '/rekap');
  await ctx.close();
  await u.close();
});

test('UI-21 halaman didiamkan sampai sesi 12 jam habis → otomatis ke Masuk tanpa klik apa pun', async ({ browser, isMobile }, info) => {
  const u = await newUser(browser, 'expire');
  const ctx = await browser.newContext({ ...anon, ...(isMobile ? { viewport: { width: 412, height: 915 } } : {}) });
  const page = await ctx.newPage();
  await page.clock.install();
  const s = await signIn(ctx, u.email);
  expect(Date.parse(s.expiresAt) - Date.parse(s.serverTime)).toBeGreaterThan(11.9 * 3600_000);
  await openAndWatch(page, '/rekapitulasi');
  await page.clock.fastForward('11:59:00'); // 1 menit sebelum habis → masih di halaman
  await expect(page).toHaveURL(/\/rekapitulasi$/);
  await page.clock.fastForward('02:00'); // lewat batas waktu
  await expectKickedOut(page, ctx, '/rekapitulasi');
  await page.screenshot({ path: `test-results/screens/12-sesi-berakhir-${info.project.name}.png` });
  await ctx.close();
  await u.close();
});

test('UI-22 keluar di satu tab → tab lain ikut ke halaman Masuk', async ({ browser, isMobile }) => {
  test.skip(isMobile, 'banyak tab diuji di desktop');
  const u = await newUser(browser, 'tabs');
  const ctx = await browser.newContext({ ...anon, viewport: { width: 1440, height: 900 } });
  await signIn(ctx, u.email);
  const a = await ctx.newPage();
  const b = await ctx.newPage();
  await a.goto('/');
  await b.goto('/busdev');
  await expect(b.getByRole('heading', { level: 1 })).toBeVisible();
  await a.getByRole('button', { name: 'Keluar' }).click();
  await expect(a).toHaveURL(/\/login$/);
  await expect(b).toHaveURL(/\/login$/, { timeout: 10_000 });
  expect((await ctx.cookies()).find((c) => c.name === 'umira_session')).toBeUndefined();
  await ctx.close();
  await u.close();
});

test('UI-23 tombol Sinkronkan dengan sesi yang sudah tidak sah → ke Masuk, bukan pesan error', async ({ browser, isMobile }) => {
  test.skip(isMobile, 'diuji di desktop');
  const u = await newUser(browser, 'sync');
  const ctx = await browser.newContext({ ...anon, viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await signIn(ctx, u.email);
  await page.goto('/mitra');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await u.revoke();
  await page.getByRole('button', { name: 'Sinkronkan sekarang' }).click();
  await expectKickedOut(page, ctx, '/mitra');
  await ctx.close();
  await u.close();
});

test('UI-24 akun dinonaktifkan saat halaman didiamkan → paling lambat 1 menit ke Masuk', async ({ browser, isMobile }) => {
  test.skip(isMobile, 'diuji di desktop');
  const u = await newUser(browser, 'idle');
  const ctx = await browser.newContext({ ...anon, viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.clock.install();
  await signIn(ctx, u.email);
  await openAndWatch(page, '/');
  await u.revoke();
  await page.clock.runFor(65_000); // jalankan jam 65 detik → pemeriksaan sesi berkala ikut berjalan
  await expectKickedOut(page, ctx);
  await ctx.close();
  await u.close();
});
