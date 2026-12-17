import type { Metadata, Viewport } from 'next';
import { ServiceWorker } from '@/components/pwa/service-worker';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'SAVORA — A Safe Place to Grow', template: '%s' },
  description: 'SAVORA (A Safer Generation): prototipe ekosistem belajar dan perlindungan pelajar Indonesia. Belajar tanpa takut, bertumbuh tanpa batas.',
  // Every page can be installed as the one SAVORA app; it opens at /app.
  manifest: '/manifest/savora',
  applicationName: 'SAVORA',
  appleWebApp: { capable: true, title: 'SAVORA', statusBarStyle: 'default' },
  icons: { apple: '/icons/savora-192.png' },
  formatDetection: { telephone: false },
};

// viewport-fit=cover lets the app use the whole screen; layouts pad with env(safe-area-inset-*).
export const viewport: Viewport = {
  themeColor: '#1e5be0',
  viewportFit: 'cover',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id" data-scroll-behavior="smooth"><body>{children}<ServiceWorker /></body></html>;
}
