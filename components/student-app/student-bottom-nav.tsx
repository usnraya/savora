'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Compass, Gamepad2, HeartHandshake, House, Trophy, UserRound, UsersRound } from 'lucide-react';
import { useUnread } from './unread';
import styles from './app.module.css';

// Same five slots for every level; slots 3 and 4 follow the level's features.
export function BottomNav({ type }: { type: 'sd' | 'smp' | 'sma' }) {
  const base = `/${type}/app`;
  const pathname = usePathname();
  const unread = useUnread();
  const dots: Record<string, number> = { [`${base}/safe-space`]: unread.safe_space, [`${base}/komunitas`]: unread.komunitas };
  const items: { href: string; label: string; Icon: typeof House; exact?: boolean }[] = [
    { href: base, label: 'Beranda', Icon: House, exact: true },
    { href: `${base}/belajar`, label: 'Belajar', Icon: BookOpen },
    ...(type === 'sd'
      ? [{ href: `${base}/bermain`, label: 'Bermain', Icon: Gamepad2 }, { href: `${base}/prestasi`, label: 'Prestasi', Icon: Trophy }]
      : [
          { href: `${base}/safe-space`, label: 'Safe Space', Icon: HeartHandshake },
          type === 'sma'
            ? { href: `${base}/eksplorasi`, label: 'Eksplorasi', Icon: Compass }
            : { href: `${base}/komunitas`, label: 'Komunitas', Icon: UsersRound },
        ]),
    { href: `${base}/profil`, label: 'Profil', Icon: UserRound },
  ];
  return (
    <nav aria-label="Menu utama" className={`${styles.nav} ${styles.studentNav}`}>
      {items.map(({ href, label, Icon, exact }) => {
        const active = exact ? pathname === href : pathname === href || pathname.startsWith(href + '/');
        const fresh = !active && (dots[href] ?? 0) > 0;
        return (
          <Link key={href} href={href} aria-current={active ? 'page' : undefined} aria-label={fresh ? `${label}, ada kabar baru` : undefined}>
            <span className={styles.navIcon}><Icon size={22} aria-hidden="true" strokeWidth={active ? 2.6 : 2} />{fresh && <span className={styles.navDot} aria-hidden="true" />}</span>{label}
          </Link>
        );
      })}
    </nav>
  );
}
