import Link from 'next/link';
import { StudentTitle } from './student-ui';
import { flashFor } from '@/lib/protection/messages';
import { levelTitle, type Progress } from '@/lib/learning/content';
import styles from './app.module.css';

// Page title under the shared student header (brand, inbox, and help live in StudentShell).
// The home page has its own greeting heading, so it shows nothing here.
// Page title under the shared student header: the same StudentTitle as SMP and SMA.
// The home page has its own greeting heading, so it shows nothing here.
export function AppHeader({ title, back, home = false }: { title: string; back?: string; home?: boolean }) {
  if (home) return null;
  return <StudentTitle title={title} back={back} />;
}

export function Tabs({ base, current, items }: { base: string; current: string; items: { id: string; label: string }[] }) {
  return (
    <nav aria-label="Pilihan tampilan" className={styles.tabs}>
      {items.map((item) => (
        <Link key={item.id} href={item.id === items[0].id ? base : `${base}?tab=${item.id}`} className={item.id === current ? styles.tabOn : styles.tab} aria-current={item.id === current ? 'page' : undefined}>{item.label}</Link>
      ))}
    </nav>
  );
}

export function pick<T extends string>(value: string | undefined, allowed: readonly T[]): T {
  return (allowed as readonly string[]).includes(value ?? '') ? (value as T) : allowed[0];
}

export function XpCard({ progress }: { progress: Progress | null }) {
  if (!progress) return <p className={styles.notice} role="status">Progresmu belum bisa dibuka sekarang. Tenang, latihan tetap bisa kamu kerjakan.</p>;
  const span = progress.next_level_xp === null ? 1 : progress.next_level_xp - progress.level_min_xp;
  const done = progress.next_level_xp === null ? 1 : progress.total_xp - progress.level_min_xp;
  return (
    <div className={styles.xp}>
      <div className={styles.medal} aria-hidden="true"><span>Lv<b>{progress.level}</b></span></div>
      <div className={styles.xpBody}>
        <strong>{levelTitle(progress.level)}</strong>
        <div className={styles.bar} role="progressbar" aria-label="Menuju level berikutnya" aria-valuemin={0} aria-valuemax={span} aria-valuenow={done}>
          <span style={{ width: `${Math.min(100, Math.round((done / span) * 100))}%` }} />
        </div>
        <p className={styles.xpNote}>{progress.next_level_xp === null ? `${progress.total_xp} XP · level tertinggi` : `${progress.total_xp} / ${progress.next_level_xp} XP`}</p>
      </div>
    </div>
  );
}

export function Flash({ code }: { code?: string }) {
  const flash = flashFor(code);
  if (!flash) return null;
  return <p role={flash.tone === 'error' ? 'alert' : 'status'} className={`${styles.flash} ${flash.tone === 'ok' ? styles.flashOk : styles.flashError}`}>{flash.text}</p>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className={styles.empty}>{children}</p>;
}

export function Callout({ children, safety = false }: { children: React.ReactNode; safety?: boolean }) {
  return <p className={`${styles.notice} ${safety ? styles.safety : ''}`}>{children}</p>;
}
