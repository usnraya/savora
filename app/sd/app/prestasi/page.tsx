import Link from 'next/link';
import { HeroKid } from '@/components/student-app/hero-kid';
import { SdIcon } from '@/components/student-app/sd-icon';
import { AppHeader, Flash, Tabs, XpCard, pick } from '@/components/student-app/ui';
import { RankList, scopeIds, type RankData } from '@/components/student-app/rank-list';

import styles from '@/components/student-app/app.module.css';
import { badges, earnedBadges } from '@/lib/learning/content';
import { loadPlan, loadProgress } from '@/lib/learning/server';
import { authedClient, call } from '@/lib/protection/rpc';

const tabs = [{ id: 'pencapaian', label: 'Pencapaian' }, { id: 'badge', label: 'Badge' }, { id: 'rank', label: 'Rank' }];

export default async function Achievements({ searchParams }: { searchParams: Promise<{ tab?: string; wilayah?: string; pesan?: string; lihat?: string }> }) {
  const sp = await searchParams;
  const tab = pick(sp.tab === 'level' ? 'rank' : sp.tab, ['pencapaian', 'badge', 'rank'] as const);
  const scope = pick(sp.wilayah, scopeIds);
  const client = await authedClient(false);
  const [progress, plan] = await Promise.all([loadProgress(client), loadPlan()]);
  const ranked = tab === 'rank' ? await call<RankData>(client, 'learning_rank', { p_scope: scope }) : null;
  const earned = new Set(earnedBadges(progress));
  // Badges and the progress ring count this grade's quizzes; badges already earned stay visible.
  const shown = badges.filter((b) => earned.has(b.id) || (b.kind === 'quiz' ? (plan.quizzes as string[]) : (plan.challenges as string[])).includes(b.id));
  const total = Math.max(plan.quizzes.length, 1);
  const finished = plan.quizzes.filter((id) => progress?.completed_quizzes.includes(id)).length;
  const percent = Math.round((finished / total) * 100);

  return (
    <>
      <AppHeader title="Prestasi" />
      <section className={styles.banner} aria-labelledby="keren">
        <div>
          <h2 id="keren">{progress && progress.total_xp > 0 ? 'Keren!' : 'Ayo mulai!'}</h2>
          <p>{progress ? `Kamu sudah mengumpulkan ${progress.total_xp} XP.` : 'Progresmu belum bisa dibuka sekarang.'}</p>
        </div>
        <div className={styles.bannerArt}><HeroKid level="sd" who="putri" /></div>
      </section>
      <Tabs base="/sd/app/prestasi" current={tab} items={tabs} />
      <Flash code={sp.pesan} />

      {!progress && <p className={styles.notice} role="status">Progres belum bisa dibuka sekarang. Coba lagi sebentar, ya.</p>}
      {progress && tab === 'pencapaian' && (
        <>
          <XpCard progress={progress} />
          <section className={styles.card} aria-labelledby="progres">
            <h2 id="progres">Progres belajar</h2>
            <div className={styles.split} style={{ marginTop: 14 }}>
              <div className={styles.ring} style={{ background: `conic-gradient(#1e5be0 ${percent}%, #e4edf8 0)` }} role="img" aria-label={`${finished} dari ${total} latihan selesai`}>
                <span className={styles.ringIn}>{percent}%</span>
              </div>
              <div><strong>{finished} / {total} latihan</strong><p className={styles.muted}>Selesaikan semua latihan kelasmu untuk mengumpulkan badge.</p></div>
            </div>
          </section>
          <section className={styles.section} aria-labelledby="badge-saya">
            <div className={styles.sectionHead}><h2 id="badge-saya">Badge yang dimiliki</h2><Link href="/sd/app/prestasi?tab=badge" className={`${styles.pill} ${styles.pillLink}`}>Lihat semua</Link></div>
            {earned.size === 0 ? <p className={styles.empty}>Belum ada badge. Selesaikan satu latihan untuk mendapat badge pertamamu.</p> : (
              <ul className={styles.badges}>
                {badges.filter((b) => earned.has(b.id)).slice(0, 3).map((badge) => <li key={badge.id} className={styles.badge}><span className={styles.medal} aria-hidden="true"><SdIcon name="level" size={56} /></span>{badge.title}</li>)}
              </ul>
            )}
          </section>
        </>
      )}

      {tab === 'badge' && (
        <ul className={styles.badges} aria-label="Semua badge">
          {shown.map((badge) => {
            const has = earned.has(badge.id);
            return (
              <li key={badge.id} className={`${styles.badge} ${has ? '' : styles.badgeOff}`}>
                <span className={styles.medal} aria-hidden="true"><SdIcon name="level" size={52} /></span>
                {badge.title}
                <small>{has ? 'Sudah dimiliki' : badge.text}</small>
              </li>
            );
          })}
        </ul>
      )}

      {tab === 'rank' && <RankList data={ranked?.ok ? ranked.data : null} base="/sd/app/prestasi?tab=rank" back="/sd/app/prestasi?tab=rank" expanded={sp.lihat === 'semua'} />}
    </>
  );
}
