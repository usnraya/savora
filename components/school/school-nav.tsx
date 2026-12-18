'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, FileText, House, KeyRound, Settings } from 'lucide-react';
import styles from './school.module.css';

type NavLink = { href: string; label: string; Icon: typeof House; match: string[]; admin?: boolean; count?: boolean };

// Five menus only. Each one opens a real, database-backed page; pages under Akun siswa need the staff
// assignment and two-step verification, and the database checks both again on every call.
const groups: { caption: string; links: NavLink[] }[] = [
  { caption: 'PERLINDUNGAN', links: [
    { href: '/sekolah/dashboard', label: 'Beranda', Icon: House, match: ['/sekolah/dashboard'] },
    { href: '/sekolah/kasus', label: 'Laporan kasus', Icon: FileText, match: ['/sekolah/kasus'], count: true },
  ] },
  { caption: 'SEKOLAH', links: [
    { href: '/sekolah/akun-siswa', label: 'Siswa & akun', Icon: KeyRound, match: ['/sekolah/akun-siswa', '/sekolah/akun-siswa/kelas', '/sekolah/akun-siswa/impor'] },
    { href: '/sekolah/akun-siswa/fitur', label: 'Program, tugas & BK', Icon: BookOpen, match: ['/sekolah/akun-siswa/fitur'] },
    { href: '/sekolah/akun-siswa/staf', label: 'Tim & pengaturan', Icon: Settings, match: ['/sekolah/akun-siswa/staf', '/sekolah/akun-siswa/kebijakan'], admin: true },
  ] },
];

// The most specific matching prefix wins, so /akun-siswa/fitur does not also mark Siswa & akun.
function currentHref(pathname: string) {
  const hits = groups.flatMap((group) => group.links.flatMap((link) => link.match
    .filter((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
    .map((prefix) => ({ href: link.href, length: prefix.length }))));
  return hits.sort((a, b) => b.length - a.length)[0]?.href;
}

export function SchoolNav({ isAdmin, attention }: { isAdmin: boolean; attention: number }) {
  const current = currentHref(usePathname());
  return (
    <nav aria-label="Navigasi sekolah" className={styles.nav}>
      {groups.map((group) => (
        <div key={group.caption} className={styles.navGroup}>
          <p className={styles.navCaption}>{group.caption}</p>
          {group.links.filter((link) => !link.admin || isAdmin).map(({ href, label, Icon, count }) => (
            <Link key={href} href={href} aria-current={href === current ? 'page' : undefined}>
              <Icon size={18} aria-hidden="true" />{label}
              {count && attention > 0 && <span className={styles.navCount}><span aria-hidden="true">{attention}</span><span className="sr-only">, {attention} perlu perhatian</span></span>}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}
