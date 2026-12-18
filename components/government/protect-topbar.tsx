'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, LifeBuoy, ShieldCheck } from 'lucide-react';
import styles from './government.module.css';

const labels: Record<string, string> = { dashboard: 'Beranda', sosialisasi: 'Sosialisasi' };

export function ProtectTopbar({ profile }: { profile: React.ReactNode }) {
  const parts = usePathname().split('/').filter(Boolean);
  const title = labels[parts[1] ?? 'dashboard'] ?? 'Beranda';
  return (
    <header className={styles.topbar}>
      <nav aria-label="Breadcrumb" className={styles.crumbs}>
        <Link href="/pemerintah/dashboard">SAVORA Protect</Link><ChevronRight size={14} aria-hidden="true" />
        <strong>{title}</strong>
      </nav>
      <div className={styles.topActions}>
        <span className={styles.scope}><ShieldCheck size={15} aria-hidden="true" /> Hanya jumlah, tanpa identitas</span>
        <span className={styles.demo}>SIMULASI / DEMO</span>
        <Link href="/bantuan?dari=portal" className={styles.inboxButton} aria-label="Bantuan" title="Bantuan"><LifeBuoy size={18} aria-hidden="true" /></Link>
        {profile}
      </div>
    </header>
  );
}
