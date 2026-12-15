/** Akun uji UI. Buat di backend: npm run user:create -- --email admin@umira.co.id --name "Admin Umira" --password "Rahasia123" */
export const STORAGE = 'test-results/.auth/admin.json';
export const ADMIN = {
  email: process.env.E2E_EMAIL || 'admin@umira.co.id',
  password: process.env.E2E_PASSWORD || 'Rahasia123',
};
