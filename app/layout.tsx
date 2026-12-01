import '@fontsource-variable/plus-jakarta-sans';
import './globals.css';
import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';

export const metadata: Metadata = {
  title: 'Monitoring Busdev & Investor · UMIRA',
  description: 'Dashboard pipeline tender Business Development dan jaringan investor/JO PT UMIRA',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
