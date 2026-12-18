import Link from 'next/link';
import { LifeBuoy, LogOut, School } from 'lucide-react';
import { SchoolNav } from './school-nav';
import { schoolCases } from './school-data';
import { adminSchools } from '@/lib/school/admin';
import { logout } from '@/app/login/actions';
import styles from './school.module.css';

// Admin menus show only for school admins (the pages check again). The count is cases assigned to this
// account that are still open and either need help now or wait for action.
export async function SchoolShell({ children }: { children: React.ReactNode }) {
  const [schools, cases] = await Promise.all([adminSchools(), schoolCases()]);
  const isAdmin = schools.some((school) => school.role === 'school_admin');
  const attention = (cases ?? []).filter((item) => item.status !== 'closed' && (item.needs_immediate_help || item.status === 'action_required')).length;
  return (
    <div className={styles.shell}>
      <a href="#konten" className={styles.skip}>Lewati ke konten</a>
      <aside className={styles.sidebar}>
        <Link href="/sekolah/dashboard" className={styles.brand}><span className={styles.logo}><School size={22} aria-hidden="true" /></span><span>savora.<small>School</small></span></Link>
        <SchoolNav isAdmin={isAdmin} attention={attention} />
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
