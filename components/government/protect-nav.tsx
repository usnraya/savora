'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { House, Megaphone } from 'lucide-react';
import styles from './government.module.css';

// Two menus: an overview per level and the ranked school list for outreach.
const links = [
  { href: '/pemerintah/dashboard', title: 'Beranda', Icon: House },
  { href: '/pemerintah/sosialisasi', title: 'Sosialisasi', Icon: Megaphone },
];

export function ProtectNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Navigasi SAVORA Protect" className={styles.nav}>
      <div className={styles.navGroup}>
        <p className={styles.navGroupLabel}>PEMANTAUAN</p>
        {links.map(({ href, title, Icon }) => (
          <Link key={href} href={href} aria-current={pathname === href || pathname.startsWith(`${href}/`) ? 'page' : undefined}>
            <Icon size={17} aria-hidden="true" /><span>{title}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
