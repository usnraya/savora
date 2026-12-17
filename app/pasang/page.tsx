import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Info } from 'lucide-react';
import { AppEntry, entryStyles as e } from '@/components/auth/app-entry';
import styles from '@/components/auth/auth.module.css';
import { InstallButton } from '@/components/landing/install-button';

export const metadata: Metadata = { title: 'Pasang SAVORA' };

export default function PasangPage() {
  return (
    <AppEntry install={false} back="/app" backLabel="Kembali" title="Pasang SAVORA" lede="Satu aplikasi untuk SD, SMP, dan SMA. Isinya menyesuaikan kelasmu.">
      <div className={e.card}>
      <div className={styles.installWrap} style={{ '--action': '#1e5be0' } as React.CSSProperties}>
        <InstallButton appName="SAVORA" openHref="/app" />
      </div>
      <p className={`${styles.note} ${styles.noteRow}`}>
        <Info size={18} aria-hidden="true" />
        <span>Memasang cuma menambah ikon SAVORA di layar HP-mu. Tanpa dipasang pun, SAVORA tetap bisa dibuka lewat browser seperti Chrome atau Safari.</span>
      </p>
      <nav className={styles.linkRow} aria-label="Tautan lain">
        <Link href="/app"><ArrowLeft size={16} aria-hidden="true" /> Nanti saja, langsung masuk</Link>
      </nav>
      </div>
    </AppEntry>
  );
}
