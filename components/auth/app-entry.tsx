import Link from 'next/link';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { Asha } from '@/components/landing/art';
import { Mark } from '@/components/landing/brand';
import { InstallLink } from './install-link';
import styles from './app-entry.module.css';

export type EntryTone = 'home' | 'sd' | 'smp' | 'sma';
export { styles as entryStyles };

// "Just opened the app" frame for signed-out students: coloured top with a small Asha, then a white
// sheet with rounded top. Full width on desktop (content up to 1040px), full screen on phones.
export function AppEntry({ tone = 'home', splash = false, install = true, raised = false, footerHelp = true, back, backLabel = 'Ganti jenjang', app, kicker, title, lede, children }: {
  tone?: EntryTone; splash?: boolean; install?: boolean; raised?: boolean; footerHelp?: boolean; back?: string; backLabel?: string; app?: string;
  kicker?: string; title: string; lede?: string; children: React.ReactNode;
}) {
  return (
    <div className={`${styles.stage} ${styles[tone]} ${raised ? styles.raised : ''}`}>
      {splash && (
        <div className={styles.splash} aria-hidden="true">
          <Mark size={84} />
          <span>savora</span>
        </div>
      )}
      <header className={styles.top}>
        <div className={styles.inner}>
          <div className={styles.bar}>
            {back && (
              <Link href={back} className={styles.round} aria-label={backLabel}><ArrowLeft size={22} aria-hidden="true" /></Link>
            )}
            <span className={styles.brand}><Mark size={30} /> savora {app && <small>{app}</small>}</span>
            {install && <InstallLink className={styles.install} />}
          </div>
          <div className={styles.hero}>
            <svg viewBox="0 0 200 220" className={styles.asha} aria-hidden="true"><Asha pose="welcome" /></svg>
            <div>
              {kicker && <p className={styles.badge}>{kicker}</p>}
              <h1>{title}</h1>
              {lede && <p className={styles.lede}>{lede}</p>}
            </div>
          </div>
        </div>
      </header>
      <main className={styles.sheet}>
        <div className={`${styles.inner} ${styles.content}`}>
          {children}
          <EntryFooter help={footerHelp} />
        </div>
      </main>
    </div>
  );
}

export type EntryRow = { href: string; icon: React.ReactNode; title: string; note?: string };

// Settings-style list of secondary actions (staff sign-in, activation, recovery).
export function EntryRows({ label, rows, grouped = false }: { label: string; rows: EntryRow[]; grouped?: boolean }) {
  return (
    <nav className={`${styles.rows} ${grouped ? styles.grouped : ''}`} aria-label={label}>
      <ul>
        {rows.map((r) => (
          <li key={r.href}>
            <Link href={r.href} className={styles.row}>
              <span className={styles.rowIcon} aria-hidden="true">{r.icon}</span>
              <span className={styles.rowText}>
                <strong>{r.title}</strong>
                {r.note && <>{' '}<small>{r.note}</small></>}
              </span>
              <ChevronRight size={18} aria-hidden="true" className={styles.rowGo} />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// Student App footer: only Bantuan (a child may need help before signing in) and the demo reminder.
// Website and Portal links live elsewhere.
// Pages with their own help list (sign-in) turn the link off so help is not offered twice.
function EntryFooter({ help }: { help: boolean }) {
  return (
    <footer className={styles.footer}>
      {help && <Link href="/bantuan?dari=app" className={styles.helpLink}>Butuh bantuan?</Link>}
      <p className={styles.footNote}>Data contoh, bukan data nyata.</p>
    </footer>
  );
}
