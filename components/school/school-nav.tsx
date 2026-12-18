'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Activity, BookOpen, FileText, House, KeyRound, Monitor, Settings, ShieldCheck, Upload, UsersRound } from 'lucide-react';
import styles from './school.module.css';

// Every link opens a real, database-backed page. Pages under Akun siswa need the staff assignment
// and two-step verification; the database checks both again on every call.
const groups = [
  { caption: 'PERLINDUNGAN', links: [
    { href: '/sekolah/dashboard', label: 'Beranda', Icon: House },
    { href: '/sekolah/kasus', label: 'Laporan kasus', Icon: FileText },
    { href: '/sekolah/tindak-lanjut', label: 'Tindak lanjut', Icon: Activity },
    { href: '/sekolah/rujukan', label: 'Rujukan', Icon: ShieldCheck },
  ] },
  { caption: 'SEKOLAH', links: [
    { href: '/sekolah/akun-siswa', label: 'Siswa & akun', Icon: KeyRound },
    { href: '/sekolah/akun-siswa/fitur', label: 'Program, tugas & BK', Icon: BookOpen },
    { href: '/sekolah/akun-siswa/kelas', label: 'Komputer kelas', Icon: Monitor },
    { href: '/sekolah/akun-siswa/impor', label: 'Impor siswa', Icon: Upload },
    { href: '/sekolah/akun-siswa/staf', label: 'Tim staf', Icon: UsersRound },
    { href: '/sekolah/akun-siswa/kebijakan', label: 'Pengaturan login', Icon: Settings },
  ] },
] as const;

const all = groups.flatMap((group) => group.links.map((link) => link.href));

// The most specific matching link is the current page (so /akun-siswa/fitur does not also mark /akun-siswa).
function currentHref(pathname: string) {
  return all.filter((href) => pathname === href || pathname.startsWith(`${href}/`)).sort((a, b) => b.length - a.length)[0];
}

export function SchoolNav() {
  const current = currentHref(usePathname());
  return (
    <nav aria-label="Navigasi sekolah" className={styles.nav}>
      {groups.map((group) => (
        <div key={group.caption} className={styles.navGroup}>
          <p className={styles.navCaption}>{group.caption}</p>
          {group.links.map(({ href, label, Icon }) => (
            <Link key={href} href={href} aria-current={href === current ? 'page' : undefined}><Icon size={18} aria-hidden="true" />{label}</Link>
          ))}
        </div>
      ))}
    </nav>
  );
}
