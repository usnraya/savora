import type { Metadata, Viewport } from 'next';
import { ServiceWorker } from '@/components/pwa/service-worker';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'SAVORA — Safe to Learn. Brave to Speak. Ready to Rise.', template: '%s' },
  description: 'SAVORA: ekosistem digital belajar, kesejahteraan, dan perlindungan anak untuk pelajar SD, SMP, dan SMA. Membangun generasi yang cerdas, berdaya, dan terlindungi.',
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
