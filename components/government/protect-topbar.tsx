'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, ChevronRight, LifeBuoy, ShieldCheck } from 'lucide-react';
import styles from './government.module.css';

const labels: Record<string, string> = { dashboard: 'Beranda', kasus: 'Rujukan', triase: 'Triase' };

export function ProtectTopbar({ profile, attention }: { profile: React.ReactNode; attention: number }) {
  const parts = usePathname().split('/').filter(Boolean);
  const title = parts.length > 2 && parts[1] === 'kasus' ? 'Detail rujukan' : labels[parts[1] ?? 'dashboard'] ?? 'Beranda';
  return (
    <header className={styles.topbar}>
      <nav aria-label="Breadcrumb" className={styles.crumbs}>
        <Link href="/pemerintah/dashboard">SAVORA Protect</Link><ChevronRight size={14} aria-hidden="true" />
        {title === 'Detail rujukan' && <><Link href="/pemerintah/kasus">Rujukan</Link><ChevronRight size={14} aria-hidden="true" /></>}
        <strong>{title}</strong>
      </nav>
      <div className={styles.topActions}>
        <span className={styles.scope}><ShieldCheck size={15} aria-hidden="true" /> Cakupan: penugasan akun</span>
        <span className={styles.demo}>SIMULASI / DEMO</span>
        <Link href="/bantuan?dari=portal" className={styles.inboxButton} aria-label="Bantuan" title="Bantuan"><LifeBuoy size={18} aria-hidden="true" /></Link>
        <Link href="/pemerintah/kasus" className={styles.inboxButton} aria-label={attention ? `Rujukan, ${attention} perlu perhatian` : 'Rujukan'} title="Rujukan">
          <Bell size={18} aria-hidden="true" />{attention > 0 && <span className={styles.bellDot} aria-hidden="true" />}
        </Link>
        {profile}
      </div>
    </header>
  );
}
