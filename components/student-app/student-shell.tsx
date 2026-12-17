import Link from 'next/link';
import { ChevronDown, LifeBuoy } from 'lucide-react';
import { BottomNav } from './student-bottom-nav';
import { InboxBell, UnreadProvider } from './unread';
import { Mark } from '@/components/landing/brand';
import styles from './app.module.css';

// Teen views (Safe Space, Komunitas, inbox, reports) are shared by SMP and SMA.
export type StudentType = 'smp' | 'sma';
export type StudentLevel = 'sd' | StudentType;

// One frame for every level: same brand, header, help button, and menu. Only the content and the
// text size (SD grade band) differ. Colours come from the shared student theme.
export function StudentShell({ children, type, band }: { children: React.ReactNode; type: StudentLevel; band?: string }) {
  const base = `/${type}/app`;
  return (
    <UnreadProvider>
    <div className={`${styles.stage} ${styles.studentStage} ${styles.smpTheme}`} data-level={type}>
      <div className={`${styles.phone} ${styles.studentPhone}`} data-band={band}>
        <div className={styles.scroll}>
          <a className={styles.skip} href="#konten">Lewati ke konten</a>
          <main id="konten" tabIndex={-1}>
            <header className={styles.studentHeader}>
              <Link href={base} className={styles.studentBrand} aria-label={`SAVORA ${type.toUpperCase()}, beranda`}>
                <Mark size={34} /><span>savora</span>
              </Link>
              <Link href="/jenjang" className={styles.levelSwitch} aria-label={`Jenjang ${type.toUpperCase()}. Ganti jenjang atau kelas`}>
                {type.toUpperCase()}<ChevronDown size={14} aria-hidden="true" strokeWidth={2.6} />
              </Link>
              <span className={styles.studentTools}>
                <InboxBell href={`${base}/kabar`} />
                <Link href={`${base}/bantuan`} className={styles.studentHelp} aria-label="Bantuan"><LifeBuoy size={20} aria-hidden="true" /></Link>
              </span>
            </header>
            {children}
          </main>
        </div>
        <BottomNav type={type} />
      </div>
    </div>
    </UnreadProvider>
  );
}
