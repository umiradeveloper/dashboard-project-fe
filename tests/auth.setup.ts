/** Login sekali, simpan cookie sesi untuk semua pengujian UI lain. */
import { expect, test as setup } from '@playwright/test';
import { ADMIN, STORAGE } from './test-account';

setup('login sebagai pengguna uji', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(ADMIN.email);
  await page.getByLabel('Password', { exact: true }).fill(ADMIN.password);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('proyek');
  await page.context().storageState({ path: STORAGE });
});
