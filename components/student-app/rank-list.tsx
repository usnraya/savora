import Link from 'next/link';
import { ChevronDown, ChevronUp, Crown, Lock, Swords } from 'lucide-react';
import { setRankVisibility } from '@/app/rank/actions';
import { duelPaths } from '@/lib/learning/duel';
import { AnimalAvatar, type Avatar } from './animal-avatar';
import styles from './app.module.css';

export type Scope = 'sekolah' | 'kota' | 'provinsi' | 'nasional';
// Default first: the regional board works for everyone; the school board needs a linked school.
export const scopeIds = ['kota', 'provinsi', 'nasional', 'sekolah'] as const;
type Row = { rank: number; pseudonym: string; avatar: Avatar; points: number; tier: string; me: boolean };
export type RankData = {
  scope: Scope; level: 'sd' | 'smp' | 'sma'; grade: number; region: string | null; hidden: boolean; my_name: string | null; total: number;
  rows: Row[]; me: { rank: number; points: number; tier: string } | null; locked?: boolean;
};

export const scopes: { id: Scope; label: string }[] = [{ id: 'sekolah', label: 'Sekolah' }, { id: 'kota', label: 'Kota' }, { id: 'provinsi', label: 'Provinsi' }, { id: 'nasional', label: 'Nasional' }];

// Class rank from duel points (migration 42): same level and grade only, pseudonyms only.
const LIMIT = 10;

export function RankList({ data, base, back, expanded = false }: { data: RankData | null; base: string; back: '/sd/app/prestasi?tab=rank' | '/smp/app/progres' | '/sma/app/progres'; expanded?: boolean }) {
  if (!data) return <p className={styles.notice} role="status">Rank belum bisa dibuka sekarang. Coba lagi sebentar, ya.</p>;
  const sep = base.includes('?') ? '&' : '?';
  const mine = data.rows.find((r) => r.me);
  const podium = [data.rows[1], data.rows[0], data.rows[2]].filter(Boolean) as Row[];
  const shown = expanded ? data.rows : data.rows.slice(0, LIMIT);
  const rest = shown.slice(3);
  // Collapsed list: keep the student's own row visible below the top 10.
  const mineBelow = !expanded && mine && mine.rank > LIMIT ? mine : null;
  const scopeHref = `${base}${sep}wilayah=${data.scope}`;
  const where = data.region ?? 'wilayahmu';

  return (
    <section className={styles.rank} aria-labelledby="rank-judul">
      <h2 id="rank-judul" className={styles.sr}>Rank kelas {data.grade}</h2>
      <nav className={styles.rankScopes} aria-label="Wilayah rank">
        {scopes.map((s) => <Link key={s.id} href={`${base}${sep}wilayah=${s.id}`} aria-current={s.id === data.scope ? 'page' : undefined}>{s.label}</Link>)}
      </nav>

      {data.locked ? (
        // Not linked to a school yet: the school board stays closed. Other boards still work.
        <div className={styles.rankLocked} role="status">
          <Lock size={26} aria-hidden="true" />
          <strong>Peringkat sekolah masih terkunci</strong>
          <span>Hubungkan sekolahmu dengan kode atau QR dari guru untuk bersaing dengan teman satu sekolah.</span>
          <Link href={`/hubungkan-sekolah?dari=profil`} className={styles.linkBtn}>Hubungkan sekolah</Link>
        </div>
      ) : (<>
      <div className={styles.rankHero} aria-live="polite">
        {data.me && !data.hidden ? (
          <>
            <span className={styles.rankHeroNo}><small>Peringkat</small>#{data.me.rank}</span>
            <span className={styles.rankHeroBody}>
              <strong>{mine && <AnimalAvatar avatar={mine.avatar} size={30} />} {data.my_name}</strong>
              <span>di {where} · {data.me.points} poin · {data.me.tier}</span>
              <small>dari {data.total} pemain kelas {data.grade}</small>
            </span>
          </>
        ) : (
          <span className={styles.rankHeroBody}>
            <strong>{data.hidden ? 'Kamu sedang disembunyikan' : 'Kamu belum punya peringkat'}</strong>
            <span>{data.hidden ? 'Tekan “Tampilkan aku di Rank” di bawah.' : 'Menangkan tanding cerdas cermat untuk dapat poin.'}</span>
          </span>
        )}
      </div>
      <p className={styles.rankCta}><Link href={duelPaths[data.level]} className={styles.studentButton}><Swords size={18} aria-hidden="true" /> Tanding sekarang</Link></p>

      {data.rows.length === 0 ? (
        <p className={styles.empty}>{data.region ? 'Belum ada pemain di sini.' : 'Wilayahmu belum terdaftar. Coba Nasional.'}</p>
      ) : (
        <>
          <ol className={styles.podium} aria-label="Tiga besar">
            {podium.map((r) => (
              <li key={r.rank} className={`${styles.podiumItem} ${styles[`podium${r.rank}`]} ${r.me ? styles.podiumMe : ''}`}>
                {r.rank === 1 && <Crown className={styles.crown} size={26} aria-hidden="true" />}
                <AnimalAvatar avatar={r.avatar} size={r.rank === 1 ? 64 : 52} />
                <strong>{r.pseudonym}{r.me && <small> (kamu)</small>}</strong>
                <span>{r.points} poin<small className={styles.rankTier}>{r.tier}</small></span>
                <b className={styles.podiumStep}>{r.rank}</b>
              </li>
            ))}
          </ol>
          {rest.length > 0 && (
            <ol className={styles.rankRows} start={4}>
              {rest.map((r) => (
                <li key={r.rank} className={r.me ? styles.rankMe : undefined}>
                  <span className={styles.rankNo}>{r.rank}</span>
                  <AnimalAvatar avatar={r.avatar} size={34} />
                  <span className={styles.rankWho}>{r.pseudonym}{r.me && <small> (kamu)</small>}</span>
                  <b>{r.points} poin<small className={styles.rankTier}>{r.tier}</small></b>
                </li>
              ))}
            </ol>
          )}
          {mineBelow && (
            <ol className={styles.rankRows} start={mineBelow.rank} aria-label="Posisimu">
              <li className={styles.rankMe}>
                <span className={styles.rankNo}>{mineBelow.rank}</span>
                <AnimalAvatar avatar={mineBelow.avatar} size={34} />
                <span className={styles.rankWho}>{mineBelow.pseudonym}<small> (kamu)</small></span>
                <b>{mineBelow.points} poin<small className={styles.rankTier}>{mineBelow.tier}</small></b>
              </li>
            </ol>
          )}
          {data.rows.length > LIMIT && (
            expanded
              ? <Link href={scopeHref} className={styles.rankMore}><ChevronUp size={18} aria-hidden="true" /> Tampilkan lebih sedikit</Link>
              : <Link href={`${scopeHref}&lihat=semua`} className={styles.rankMore}><ChevronDown size={18} aria-hidden="true" /> Lihat lebih banyak</Link>
          )}
        </>
      )}

      </>)}

      <p className={styles.rankHide}>Hanya nama samaran yang tampil. Pemain lain di prototipe ini adalah akun contoh fiktif.</p>
      {data.hidden && (
        // Only for students who hid themselves earlier, so they can come back.
        <form action={setRankVisibility}>
          <input type="hidden" name="back" value={back} />
          <input type="hidden" name="visible" value="ya" />
          <button type="submit" className={styles.linkBtn}>Tampilkan aku di Rank</button>
        </form>
      )}
    </section>
  );
}
