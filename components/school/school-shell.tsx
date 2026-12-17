import Link from 'next/link';
import { LifeBuoy, LogOut, School } from 'lucide-react';
import { SchoolNav } from './school-nav';
import { logout } from '@/app/login/actions';
import styles from './school.module.css';

export function SchoolShell({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.shell}>
      <a href="#konten" className={styles.skip}>Lewati ke konten</a>
      <aside className={styles.sidebar}>
        <Link href="/sekolah/dashboard" className={styles.brand}><span className={styles.logo}><School size={22} aria-hidden="true" /></span><span>savora.<small>School</small></span></Link>
        <p className={styles.navCaption}>SCHOOL PROTECTION CENTER</p>
        <SchoolNav />
        <form action={logout} className={styles.logout}><button type="submit"><LogOut size={18} aria-hidden="true" /> Keluar</button></form>
      </aside>
      <div className={styles.body}>
        <header className={styles.header}>
          <div><p className={styles.headerLabel}>RUANG KERJA</p><strong>SAVORA School</strong></div>
          <div className={styles.headerActions}><span className={styles.demo}>SIMULASI / DEMO</span><Link href="/bantuan?dari=portal" className={styles.help}><LifeBuoy size={18} aria-hidden="true" /> Bantuan</Link></div>
        </header>
        <main id="konten" tabIndex={-1} className={styles.main}>{children}</main>
        <footer className={styles.footer}>SAVORA School · Prototipe perlindungan pelajar · Data fiktif</footer>
      </div>
    </div>
  );
}
