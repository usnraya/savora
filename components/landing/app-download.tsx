import Link from 'next/link';
import { Download } from 'lucide-react';
import { apps, appIds } from '@/lib/landing/apps';
import { AppIcon } from './app-icon';
import styles from './landing.module.css';

// Store-style demo. Not listed on the App Store or Google Play: installing adds a web shortcut (PWA).
export function AppDownload() {
  return (
    <section id="unduh" className={`${styles.wrap} ${styles.section}`} aria-labelledby="judul-unduh">
      <div className={styles.headLeft}>
        <p className={styles.label}>PILIH RUANGMU</p>
        <h2 id="judul-unduh" className={styles.h2}>Mulai dari jenjangmu.</h2>
        <p className={styles.lede}>Tiga ruang, satu tujuan: menemanimu belajar dan bertumbuh dengan lebih nyaman.</p>
      </div>
      <ul className={styles.storeGrid}>
        {appIds.map((id) => {
          const app = apps[id];
          return (
            <li key={id} className={styles.storeCard}>
              <div className={styles.storeHead}>
                <AppIcon app={app} size={64} />
                <div>
                  <h3>{app.name}</h3>
                  <p className={styles.storeMeta}>{app.level} · {app.grades}</p>
                </div>
              </div>
              <p className={styles.storeText}>{app.tagline}</p>
              <Link href="/pasang" className={styles.btnPrimary} aria-label={`Pasang SAVORA untuk ${app.level}`}><Download size={16} aria-hidden="true" /> Pasang</Link>
            </li>
          );
        })}
      </ul>
      <p className={styles.noteBox}>Satu aplikasi untuk semua jenjang; isinya menyesuaikan kelasmu. Tombol pasang menambahkan ikon SAVORA ke layar HP, bukan unduhan dari App Store atau Google Play. Satu akun dipakai dari SD sampai SMA: daftar sendiri dengan Google, atau pakai akun dari sekolah.</p>
    </section>
  );
}
