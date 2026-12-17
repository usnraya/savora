'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Gamepad2, House, Trophy, UserRound } from 'lucide-react';
import styles from './app.module.css';

const items = [
  { href: '/sd/app', label: 'Beranda', Icon: House, exact: true },
  { href: '/sd/app/belajar', label: 'Belajar', Icon: BookOpen },
  { href: '/sd/app/bermain', label: 'Bermain', Icon: Gamepad2 },
  { href: '/sd/app/prestasi', label: 'Prestasi', Icon: Trophy },
  { href: '/sd/app/profil', label: 'Profil', Icon: UserRound },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Menu utama" className={styles.nav}>
      {items.map(({ href, label, Icon, ...rest }) => {
        const active = 'exact' in rest ? pathname === href : pathname === href || pathname.startsWith(href + '/');
        return (
          <Link key={href} href={href} aria-current={active ? 'page' : undefined}>
            <Icon size={24} aria-hidden="true" strokeWidth={active ? 2.6 : 2} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
