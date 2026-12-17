'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { noUnread, parseUnread, type Unread } from '@/lib/student/inbox';
import styles from './app.module.css';

const UnreadContext = createContext<Unread>(noUnread);
export const useUnread = () => useContext(UnreadContext);

// Refreshes the badge numbers after every navigation, when the app comes back to the foreground,
// and when a push notification arrives while it is open. Each request is cancelled when the student moves on, and nothing is fetched while
// the app is in the background. Failures keep the last numbers; badges are only a convenience.
export function UnreadProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [unread, setUnread] = useState<Unread>(noUnread);
  useEffect(() => {
    let controller: AbortController | null = null;
    const load = () => {
      if (document.visibilityState !== 'visible') return;
      controller?.abort();
      const current = new AbortController();
      controller = current;
      fetch('/api/kabar', { cache: 'no-store', signal: current.signal, credentials: 'same-origin' })
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error('status'))))
        .then((data: unknown) => { if (!current.signal.aborted) setUnread(parseUnread([data])); })
        .catch(() => {});
    };
    // Let the page finish loading first, so the request never competes with navigation.
    const timer = window.setTimeout(load, 250);
    const onVisible = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', onVisible);
    // A push notification arrived while the app is open: refresh the numbers now.
    const onMessage = (event: MessageEvent) => { if ((event.data as { type?: unknown } | null)?.type === 'savora-kabar') load(); };
    const sw = 'serviceWorker' in navigator ? navigator.serviceWorker : null;
    sw?.addEventListener('message', onMessage);
    return () => {
      window.clearTimeout(timer); controller?.abort();
      document.removeEventListener('visibilitychange', onVisible);
      sw?.removeEventListener('message', onMessage);
    };
  }, [pathname]);
  return <UnreadContext.Provider value={unread}>{children}</UnreadContext.Provider>;
}

// `kid`: the larger round SD header button.
export function InboxBell({ href, kid = false }: { href: string; kid?: boolean }) {
  const { kabar } = useUnread();
  const text = kabar > 0 ? `Kabar, ${kabar} baru` : 'Kabar';
  return (
    <Link href={href} className={kid ? `${styles.iconBtn} ${styles.kidBell}` : styles.studentHelp} aria-label={text}>
      <Bell size={kid ? 24 : 20} aria-hidden="true" />
      {kabar > 0 && <span className={styles.bellCount} aria-hidden="true">{kabar > 9 ? '9+' : kabar}</span>}
    </Link>
  );
}

// Small red dot on a tile when an area has news (SD Bantuan tile for report updates).
export function UnreadDot({ area, label }: { area: 'lapor'; label: string }) {
  const unread = useUnread();
  return unread[area] > 0 ? <span className={styles.dot} role="img" aria-label={label} /> : null;
}

// Inline "Baru" tag inside a link (SD Bantuan → Lihat laporanku).
export function UnreadTag({ area }: { area: 'lapor' }) {
  const unread = useUnread();
  return unread[area] > 0 ? <span className={styles.newTag}>Baru<span className={styles.sr}>: ada kabar tentang laporanmu</span></span> : null;
}
