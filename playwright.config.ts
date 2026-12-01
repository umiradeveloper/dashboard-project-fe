import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  reporter: [['list'], ['json', { outputFile: 'test-results/ui-results.json' }]],
  use: { baseURL: process.env.BASE_URL || 'http://localhost:3000', locale: 'id-ID', timezoneId: 'Asia/Jakarta' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
