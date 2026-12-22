import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Toaster } from '@/components/ui/toaster';
import { SiteHeader } from '@/components/site-header';
import { GameLoading } from '@/components/game-loading';
import './globals.css';

export const metadata: Metadata = {
  title: 'GameNight',
  description: 'Nine pass-and-play party games for one screen.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-body bg-background text-foreground antialiased">
        <SiteHeader />
        <Suspense fallback={<GameLoading fullScreen />}>{children}</Suspense>
        <Toaster />
      </body>
    </html>
  );
}
