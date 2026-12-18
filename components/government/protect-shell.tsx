import Link from 'next/link';
import { Shield } from 'lucide-react';
import { ProtectTopbar } from './protect-topbar';
import { ProtectNav } from './protect-nav';
import { ProtectProfileMenu } from './protect-profile-menu';
import styles from './government.module.css';

// The government space only reads aggregate counts per school; it receives no reports or referrals.
export function ProtectShell({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#protect-content">Lewati ke konten</a>
      <aside className={styles.sidebar}>
        <Link href="/pemerintah/dashboard" className={styles.brand}><span className={styles.logo}><Shield size={23} aria-hidden="true" /></span><span>savora.<small>Protect</small></span></Link>
        <ProtectNav />
      </aside>
      <div className={styles.body}>
        <ProtectTopbar profile={<ProtectProfileMenu />} />
        <main id="protect-content" tabIndex={-1} className={styles.main}>{children}</main>
        <footer className={styles.footer}>SAVORA Protect · Prototipe simulasi · Tidak terhubung ke lembaga nyata</footer>
      </div>
    </div>
  );
}
