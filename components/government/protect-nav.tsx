'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Activity, BarChart3, Bell, Building2, ClipboardList, FileText, GraduationCap, Handshake, House, LockKeyhole, Settings, ShieldCheck, Users } from 'lucide-react';
import styles from './government.module.css';

const groups = [
  { label: 'RINGKASAN', links: [{ href: '/pemerintah/dashboard', title: 'Dashboard wilayah', Icon: House }] },
  { label: 'MANAJEMEN KASUS', links: [
    { href: '/pemerintah/kasus', title: 'Inbox rujukan', Icon: Bell },
    { href: '/pemerintah/kasus?tab=assigned', title: 'Manajemen kasus', Icon: FileText },
    { href: '/pemerintah/monitoring', title: 'Monitoring tindak lanjut', Icon: Activity },
  ] },
  { label: 'KOORDINASI', links: [
    { href: '/pemerintah/koordinasi', title: 'Koordinasi lintas lembaga', Icon: Handshake },
    { href: '/pemerintah/sekolah', title: 'Direktori sekolah', Icon: GraduationCap },
    { href: '/pemerintah/lembaga', title: 'Direktori lembaga', Icon: Building2 },
  ] },
  { label: 'INSIGHT & PENCEGAHAN', links: [
    { href: '/pemerintah/analitik', title: 'Analitik wilayah', Icon: BarChart3 },
    { href: '/pemerintah/pemetaan', title: 'Pemetaan agregat', Icon: Activity },
    { href: '/pemerintah/program', title: 'Program pencegahan', Icon: ShieldCheck },
    { href: '/pemerintah/laporan', title: 'Laporan & evaluasi', Icon: ClipboardList },
  ] },
  { label: 'ADMINISTRASI', links: [
    { href: '/pemerintah/tim', title: 'Tim & hak akses', Icon: Users },
    { href: '/pemerintah/audit', title: 'Audit aktivitas', Icon: ClipboardList },
    { href: '/pemerintah/keamanan', title: 'Keamanan data', Icon: LockKeyhole },
    { href: '/pemerintah/pengaturan', title: 'Pengaturan', Icon: Settings },
  ] },
] as const;

function hrefPath(href: string) { return href.split('?')[0]; }

export function ProtectNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  return (
    <nav aria-label="Navigasi SAVORA Protect" className={styles.nav}>
      {groups.map((group) => (
        <div key={group.label} className={styles.navGroup}>
          <p className={styles.navGroupLabel}>{group.label}</p>
          {group.links.map(({ href, title, Icon }) => {
            const path = hrefPath(href);
            const caseArea = path === '/pemerintah/kasus';
            const tabMatches = href.includes('?tab=') ? searchParams.get('tab') === 'assigned' : !searchParams.has('tab');
            const active = (pathname === path && (!caseArea || tabMatches))
              || (pathname.startsWith('/pemerintah/kasus/') && caseArea && !searchParams.has('tab'));
            return <Link key={href} href={href} aria-current={active ? 'page' : undefined} title={title}><Icon size={17} aria-hidden="true" /><span>{title}</span></Link>;
          })}
        </div>
      ))}
    </nav>
  );
}
