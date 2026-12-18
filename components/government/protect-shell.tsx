import Link from 'next/link';
import { Shield } from 'lucide-react';
import { ProtectTopbar } from './protect-topbar';
import { ProtectNav } from './protect-nav';
import { ProtectProfileMenu } from './protect-profile-menu';
import { ProtectBell } from './protect-bell';
import { govData, govNotices, needsAttention } from './protect-data';
import styles from './government.module.css';

export async function ProtectShell({ children }: { children: React.ReactNode }) {
  const [{ mine, triage }, notices] = await Promise.all([govData(), govNotices()]);
  const attention = (mine ?? []).filter(needsAttention).length;
  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#protect-content">Lewati ke konten</a>
      <aside className={styles.sidebar}>
        <Link href="/pemerintah/dashboard" className={styles.brand}><span className={styles.logo}><Shield size={23} aria-hidden="true" /></span><span>savora.<small>Protect</small></span></Link>
        <ProtectNav isSupervisor={triage !== null} attention={attention} waiting={triage?.length ?? 0} />
      </aside>
      <div className={styles.body}>
        <ProtectTopbar profile={<ProtectProfileMenu />} bell={<ProtectBell notices={notices} />} />
        <main id="protect-content" tabIndex={-1} className={styles.main}>{children}</main>
        <footer className={styles.footer}>SAVORA Protect · Prototipe simulasi · Tidak terhubung ke lembaga nyata</footer>
      </div>
    </div>
  );
}
