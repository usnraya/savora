import { KeyRound, LogOut, MonitorX } from 'lucide-react';
import { logout } from '@/app/login/actions';
import { signOutEverywhere } from '@/app/profil/perangkat/actions';
import { authedClient, call } from '@/lib/protection/rpc';
import { Row } from './student-ui';
import styles from './app.module.css';

// Profile "Akun" section for SMP and SMA. Only actions that work for this account are shown:
// "Cara masuk" appears when the account has sign-in methods to manage (school or Google accounts).
// PIN devices are SD only, so SMP/SMA get "sign out everywhere" right here, with a confirm step.
export async function AccountSettings() {
  const methods = await call<unknown[]>(await authedClient(false), 'my_login_methods');
  const manageable = methods.ok && Array.isArray(methods.data) && methods.data.length > 0;
  return (
    <section className={styles.studentSection} aria-labelledby="akun-judul">
      <h2 id="akun-judul">Akun</h2>
      <ul className={styles.studentList}>
        {manageable && <li><Row href="/profil/masuk" icon={<KeyRound size={22} aria-hidden="true" />} title="Cara masuk" text="Google, nama pengguna, dan kata sandi" /></li>}
        <li>
          <details className={styles.confirmRow}>
            <summary className={styles.studentRow}>
              <span className={styles.studentRowIcon}><MonitorX size={22} aria-hidden="true" /></span>
              <span className={styles.studentRowBody}><strong>Keluar dari semua perangkat</strong><small>Kalau HP hilang atau akunmu pernah dipakai di HP lain</small></span>
            </summary>
            <form action={signOutEverywhere} className={styles.confirmBody}>
              <p>Semua perangkat akan keluar, termasuk yang ini. Kamu perlu masuk lagi.</p>
              <button type="submit" className={styles.studentButton}>Ya, keluar dari semua</button>
            </form>
          </details>
        </li>
        <li>
          <form action={logout}>
            <button type="submit" className={`${styles.studentRow} ${styles.studentRowDanger}`}>
              <span className={styles.studentRowIcon}><LogOut size={22} aria-hidden="true" /></span>
              <span className={styles.studentRowBody}><strong>Keluar</strong><small>Selalu keluar kalau memakai HP atau komputer bersama</small></span>
            </button>
          </form>
        </li>
      </ul>
      <p className={styles.studentNotice}>Akun ini memakai data fiktif. Cerita publik memakai nama samaran, tapi isinya tetap bisa membuat seseorang dikenali. Jangan bagikan nama asli, alamat, nomor telepon, atau kata sandi.</p>
    </section>
  );
}
