'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { House, Inbox, Megaphone, UserCheck } from 'lucide-react';
import styles from './government.module.css';

type NavLink = { href: string; title: string; Icon: typeof House; count?: number; supervisor?: boolean };

// Four menus, each a real page backed by the database. Triase is for supervisors only; the
// database refuses everyone else as well.
export function ProtectNav({ isSupervisor, attention, waiting }: { isSupervisor: boolean; attention: number; waiting: number }) {
  const pathname = usePathname();
  const links: NavLink[] = [
    { href: '/pemerintah/dashboard', title: 'Beranda', Icon: House },
    { href: '/pemerintah/sosialisasi', title: 'Sosialisasi', Icon: Megaphone },
    { href: '/pemerintah/kasus', title: 'Rujukan', Icon: Inbox, count: attention },
    { href: '/pemerintah/triase', title: 'Triase', Icon: UserCheck, count: waiting, supervisor: true },
  ];
  return (
    <nav aria-label="Navigasi SAVORA Protect" className={styles.nav}>
      <div className={styles.navGroup}>
        <p className={styles.navGroupLabel}>PERLINDUNGAN</p>
        {links.filter((link) => !link.supervisor || isSupervisor).map(({ href, title, Icon, count }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link key={href} href={href} aria-current={active ? 'page' : undefined}>
              <Icon size={17} aria-hidden="true" /><span>{title}</span>
              {count ? <span className={styles.navCount}><span aria-hidden="true">{count}</span><span className="sr-only">, {count} perlu perhatian</span></span> : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
