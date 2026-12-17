'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, ChevronRight, ShieldCheck } from 'lucide-react';
import styles from './government.module.css';

const labels: Record<string, string> = {
  dashboard: 'Dashboard wilayah', kasus: 'Inbox rujukan', monitoring: 'Monitoring tindak lanjut', koordinasi: 'Koordinasi lintas lembaga',
  sekolah: 'Direktori sekolah', lembaga: 'Direktori lembaga', analitik: 'Analitik wilayah', pemetaan: 'Pemetaan agregat',
  program: 'Program pencegahan', laporan: 'Laporan & evaluasi', tim: 'Tim & hak akses', audit: 'Audit aktivitas',
  keamanan: 'Keamanan data', pengaturan: 'Pengaturan',
};

export function ProtectTopbar({ profile }: { profile: React.ReactNode }) {
  const pathname = usePathname();
  const last = pathname.split('/').filter(Boolean).at(-1) ?? 'dashboard';
  const title = labels[last] ?? 'Detail rujukan';
  return (
    <header className={styles.topbar}>
      <nav aria-label="Breadcrumb" className={styles.crumbs}>
        <Link href="/pemerintah/dashboard">SAVORA Protect</Link><ChevronRight size={14} aria-hidden="true" /><strong>{title}</strong>
      </nav>
      <div className={styles.topActions}>
        <span className={styles.scope}><ShieldCheck size={15} aria-hidden="true" /> Cakupan: penugasan akun</span>
        <span className={styles.demo}>SIMULASI / DEMO</span>
        <Link href="/pemerintah/kasus" className={styles.inboxButton} aria-label="Buka inbox rujukan" title="Inbox rujukan"><Bell size={18} aria-hidden="true" /></Link>
        {profile}
      </div>
    </header>
  );
}
