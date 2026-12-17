import Link from 'next/link';
import { BottomNav } from './student-bottom-nav';
import { InboxBell, UnreadProvider } from './unread';
import { Mark } from '@/components/landing/brand';
import styles from './app.module.css';

export type StudentType = 'smp' | 'sma';

export function StudentShell({ children, type }: { children: React.ReactNode; type: StudentType }) {
  const name = type === 'smp' ? 'Connect' : 'Rise';
  return (
    <UnreadProvider>
    <div className={`${styles.stage} ${styles.studentStage} ${type === 'sma' ? styles.smaTheme : styles.smpTheme}`}>
      <div className={`${styles.phone} ${styles.studentPhone}`}>
        <div className={styles.scroll}>
          <a className={styles.skip} href="#konten">Lewati ke konten</a>
          <main id="konten" tabIndex={-1}>
            <header className={styles.studentHeader}>
              <Link href={`/${type}/app`} className={styles.studentBrand} aria-label={`SAVORA ${name}, beranda`}><Mark size={34} /><span>savora<span className={styles.studentBrandAccent}>. {name}</span><small>{type.toUpperCase()}</small></span></Link>
              <span className={styles.studentTools}>
                <InboxBell href={`/${type}/app/kabar`} />
                <Link href={`/${type}/app/bantuan`} className={styles.studentHelp} aria-label="Panduan bantuan">?</Link>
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
