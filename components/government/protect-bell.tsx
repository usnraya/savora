import Link from 'next/link';
import { AlertTriangle, Bell, Inbox, School, UserCheck } from 'lucide-react';
import styles from './government.module.css';

export type GovNotice = { key: string; tone: 'urgent' | 'new' | 'triage' | 'school'; title: string; text: string; href: string };

const icons = {
  urgent: <AlertTriangle size={17} aria-hidden="true" />,
  new: <Inbox size={17} aria-hidden="true" />,
  triage: <UserCheck size={17} aria-hidden="true" />,
  school: <School size={17} aria-hidden="true" />,
};

// Notifications for this account's own scope only, worked out on the server for each request.
// Native disclosure, so it opens without client JavaScript.
export function ProtectBell({ notices }: { notices: GovNotice[] }) {
  const count = notices.length;
  return (
    <details className={styles.bellMenu}>
      <summary className={styles.inboxButton} aria-label={count ? `Notifikasi, ${count} perlu perhatian` : 'Notifikasi'} title="Notifikasi">
        <Bell size={18} aria-hidden="true" />
        {count > 0 && <span className={styles.bellCount} aria-hidden="true">{count > 9 ? '9+' : count}</span>}
      </summary>
      <div className={styles.bellDropdown}>
        <p className={styles.bellHead}>Notifikasi</p>
        {count === 0 ? <p className={styles.bellEmpty}>Tidak ada yang menunggu tindakanmu.</p> : (
          <ul className={styles.bellList}>
            {notices.map((n) => (
              <li key={n.key}>
                <Link href={n.href} className={styles.bellItem}>
                  <span className={`${styles.bellIcon} ${styles[`bell_${n.tone}`]}`}>{icons[n.tone]}</span>
                  <span><strong>{n.title}</strong><small>{n.text}</small></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link href="/pemerintah/kasus" className={styles.bellAll}>Lihat semua rujukan</Link>
      </div>
    </details>
  );
}
