import Link from 'next/link';
import { ChevronDown, LogOut, UserRound } from 'lucide-react';
import { logout } from '@/app/login/actions';
import styles from './government.module.css';

// Native disclosure works without client JavaScript; this demo does not expose fictional personal details.
export function ProtectProfileMenu() {
  return (
    <details className={styles.profileMenu}>
      <summary className={styles.profileTrigger} aria-label="Profil akun demo">
        <span className={styles.profileAvatar}><UserRound size={19} aria-hidden="true" /></span>
        <span className={styles.profileLabel}><strong>Akun demo</strong><small>Petugas pemerintah</small></span>
        <ChevronDown size={15} aria-hidden="true" className={styles.profileChevron} />
      </summary>
      <div className={styles.profileDropdown}>
        <p>Peran dan akses ditetapkan oleh operator demo. Menu ini tidak mengubah hak akses.</p>
        <Link href="/pemerintah/keamanan">Keamanan data</Link>
        <form action={logout}><button type="submit"><LogOut size={17} aria-hidden="true" /> Keluar</button></form>
      </div>
    </details>
  );
}
