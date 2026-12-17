import Link from 'next/link';
import { Asha, type AshaPose } from '@/components/landing/art';
import { Logo } from '@/components/landing/brand';
import styles from './auth.module.css';

// Frame for the remaining Portal-side account pages (school sign-up, staff join, staff security).
// Student screens use AppEntry instead.
export function AuthLayout({ children, pose = 'welcome', aside, topAction }: {
  children: React.ReactNode; pose?: AshaPose; aside?: string;
  /** Small action shown above the card, top-right (e.g. install). */
  topAction?: React.ReactNode;
}) {
  return (
    <div className={styles.page}>
      <div className={styles.frame}>
        <aside className={styles.art} aria-hidden="true">
          <svg viewBox="0 0 200 220" className={styles.mascot}><Asha pose={pose} /></svg>
          <p>{aside ?? 'Ruang aman untuk belajar dan bertumbuh.'}</p>
        </aside>
        <div className={styles.panelCol}>
          {topAction && <div className={styles.topAction}>{topAction}</div>}
          <main className={styles.panel}>
            <div className={styles.brand}><Logo /></div>
            {children}
          </main>
        </div>
      </div>
      <footer className={styles.footer}>
        <nav aria-label="Tautan bantuan">
          <Link href="/portal">SAVORA Portal</Link>
          <Link href="/bantuan?dari=portal">Bantuan</Link>
          <Link href="/privasi">Privasi</Link>
          <Link href="/ketentuan">Ketentuan</Link>
          <Link href="/beranda">Situs SAVORA</Link>
        </nav>
        <p>Prototipe dengan data fiktif. Jangan masukkan data pribadi nyata.</p>
      </footer>
    </div>
  );
}
