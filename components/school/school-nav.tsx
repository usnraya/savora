'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Activity, BarChart3, BookOpen, ClipboardCheck, FileText, GraduationCap, House, KeyRound, Settings, ShieldCheck, UsersRound } from 'lucide-react';
import styles from './school.module.css';

const links = [
  { href: '/sekolah/dashboard', label: 'Beranda', Icon: House },
  { href: '/sekolah/verifikasi', label: 'Verifikasi pelajar', Icon: ClipboardCheck },
  { href: '/sekolah/pelajar', label: 'Data pelajar', Icon: GraduationCap },
  { href: '/sekolah/akun-siswa', label: 'Akun siswa', Icon: KeyRound },
  { href: '/sekolah/kasus', label: 'Laporan kasus', Icon: FileText },
  { href: '/sekolah/tindak-lanjut', label: 'Tindak lanjut', Icon: Activity },
  { href: '/sekolah/rujukan', label: 'Rujukan', Icon: ShieldCheck },
  { href: '/sekolah/edukasi', label: 'Program edukasi', Icon: BookOpen },
  { href: '/sekolah/analitik', label: 'Analitik', Icon: BarChart3 },
  { href: '/sekolah/tim', label: 'Tim & hak akses', Icon: UsersRound },
  { href: '/sekolah/audit', label: 'Audit aktivitas', Icon: Activity },
  { href: '/sekolah/pengaturan', label: 'Pengaturan', Icon: Settings },
] as const;

export function SchoolNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Navigasi sekolah" className={styles.nav}>
      {links.map(({ href, label, Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return <Link key={href} href={href} aria-current={active ? 'page' : undefined}><Icon size={18} aria-hidden="true" />{label}</Link>;
      })}
    </nav>
  );
}
