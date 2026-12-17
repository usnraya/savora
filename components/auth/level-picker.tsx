import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { apps, type AppId } from '@/lib/landing/apps';
import { AppEntry, entryStyles as e } from './app-entry';
import styles from './auth.module.css';

// SAVORA App start screen (students only): pick a school level, then see only the ways to sign in
// that fit it. Choosing a level is navigation only; the server decides access after sign-in.
const order: AppId[] = ['sd', 'smp', 'sma'];
// What each level's app is for, in words a student understands (instead of the app's brand name).
const purpose: Record<AppId, string> = {
  sd: 'Belajar dan bermain',
  smp: 'Belajar dan berteman',
  sma: 'Belajar dan merencanakan masa depan',
};

export function LevelPicker({ message, notice }: { message?: string | null; notice?: string | null }) {
  return (
    <AppEntry splash title="Selamat datang di SAVORA" lede="Teman belajar dan tempat aman untukmu.">
      {message && <p className={styles.error} role="alert">{message}</p>}
      {notice && !message && <p className={styles.success} role="status">{notice}</p>}
      <section aria-labelledby="pilih-jenjang">
        <h2 id="pilih-jenjang" className={e.sheetTitle}>Kamu siswa jenjang apa?</h2>
        <ul className={e.levels} aria-label="Pilih jenjang">
          {order.map((id) => {
            const app = apps[id];
            return (
              <li key={id}>
                <Link href={`/masuk?jenjang=${id}`} className={`${e.level} ${e[`level_${id}`]}`}>
                  <span className={e.levelBadge} aria-hidden="true">{app.level}</span>
                  <span className={e.levelText}>
                    <strong>{app.level}</strong>
                    <small>{purpose[id]}</small>
                  </span>
                  <ChevronRight size={20} aria-hidden="true" className={e.levelGo} />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </AppEntry>
  );
}
