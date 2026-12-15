import { defineConfig, devices } from '@playwright/test';

const STORAGE = 'test-results/.auth/admin.json';

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  reporter: [['list'], ['json', { outputFile: 'test-results/ui-results.json' }]],
  use: { baseURL: process.env.BASE_URL || 'http://localhost:3000', locale: 'id-ID', timezoneId: 'Asia/Jakarta' },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    { name: 'desktop', dependencies: ['setup'], testIgnore: /auth\.setup\.ts|test-account\.ts/, use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, storageState: STORAGE } },
    { name: 'mobile', dependencies: ['setup'], testIgnore: /auth\.setup\.ts|test-account\.ts/, use: { ...devices['Pixel 7'], storageState: STORAGE } },
  ],
});
