import { Award, Check, Gift, Lock } from 'lucide-react';
import { StudentEmpty, StudentFlash, StudentTitle } from '@/components/student-app/student-ui';
import styles from '@/components/student-app/app.module.css';
import { loadSmpProgress } from '@/lib/learning/smp-server';
import { smpBadges, smpChallenges, smpLevelTitle, smpLevels, smpLessons, type SmpChallengeId } from '@/lib/learning/smp-content';
import { authedClient, call } from '@/lib/protection/rpc';
import { RankList, type RankData } from '@/components/student-app/rank-list';
import { pick } from '@/components/student-app/ui';
import { claimSmpChallenge } from './actions';

export const dynamic = 'force-dynamic';

export default async function Progress({ searchParams }: { searchParams: Promise<{ pesan?: string; wilayah?: string; lihat?: string }> }) {
  const { pesan, wilayah, lihat } = await searchParams;
  const client = await authedClient(false);
  const progress = await loadSmpProgress(client);
  const ranked = await call<RankData>(client, 'learning_rank', { p_scope: pick(wilayah, ['kota', 'provinsi', 'nasional'] as const) });
  const earned = new Set([...(progress?.completed_quizzes ?? []), ...(progress?.claimed_challenges ?? [])]);
  const span = progress && progress.next_level_xp !== null ? progress.next_level_xp - progress.level_min_xp : 1;
  const done = progress ? (progress.next_level_xp === null ? 1 : progress.total_xp - progress.level_min_xp) : 0;
  return (
    <>
      <StudentTitle title="Progres dan tantangan" back="/smp/app" subtitle="Level, tantangan, badge, dan rank kelasmu." />
      <StudentFlash code={pesan} />
      {!progress ? <StudentEmpty>Progres belum dapat dimuat. Pastikan mode demo aktif, lalu coba lagi.</StudentEmpty> : (
        <>
          <section className={styles.studentCard} aria-labelledby="level"><h2 id="level">Level {progress.level} · {smpLevelTitle(progress.level)}</h2>
            <p><strong>{progress.total_xp} XP</strong>{progress.next_level_xp !== null && ` · ${progress.next_level_xp - progress.total_xp} XP lagi ke level berikutnya`}</p>
            <div className={styles.studentMeter} role="progressbar" aria-label="Menuju level berikutnya" aria-valuemin={0} aria-valuemax={span} aria-valuenow={Math.min(done, span)}><span style={{ width: `${Math.min(100, Math.round((done / span) * 100))}%` }} /></div>
          </section>
          <section className={styles.studentSection} aria-labelledby="rank"><h2 id="rank">Rank</h2>
            <RankList data={ranked.ok ? ranked.data : null} base="/smp/app/progres" back="/smp/app/progres" expanded={lihat === 'semua'} />
          </section>
          <section className={styles.studentSection} aria-labelledby="tantangan"><h2 id="tantangan">Tantangan</h2>
            <ul className={styles.studentList}>{(Object.keys(smpChallenges) as SmpChallengeId[]).map((id) => {
              const claimed = progress.claimed_challenges.includes(id); const claimable = progress.claimable_challenges.includes(id);
              return (<li key={id} className={styles.studentCard} style={{ marginTop: 0 }}><strong><Gift size={16} aria-hidden="true" style={{ display: 'inline', verticalAlign: -3 }} /> {smpChallenges[id].title}</strong><p>{smpChallenges[id].text} · {smpChallenges[id].xp} XP</p>
                {claimed ? <span className={styles.studentBadge}>Hadiah sudah diambil</span> : claimable ? <form action={claimSmpChallenge}><input type="hidden" name="challenge" value={id} /><button type="submit" className={styles.studentButton}>Ambil {smpChallenges[id].xp} XP</button></form> : <span className={styles.studentBadge}>Belum selesai</span>}</li>);
            })}</ul>
          </section>
          <section className={styles.studentSection} aria-labelledby="badge"><h2 id="badge">Badge</h2>
            <ul className={styles.studentBadges}>{smpBadges.map((badge) => { const has = earned.has(badge.id); return (<li key={badge.id} className={has ? styles.studentBadgeOn : styles.studentBadgeOff}>{has ? <Award size={22} aria-hidden="true" /> : <Lock size={20} aria-hidden="true" />}<strong>{badge.title}</strong><small>{has ? 'Dimiliki' : badge.text}</small></li>); })}</ul>
          </section>
          <section className={styles.studentSection} aria-labelledby="tangga"><h2 id="tangga">Tangga level</h2>
            <ol className={styles.studentList}>{smpLevels.map((item) => (<li key={item.level} className={styles.studentRow} aria-current={progress.level === item.level ? 'step' : undefined} style={progress.level === item.level ? { borderColor: '#245ea8' } : undefined}><span className={styles.studentRowIcon}>{progress.level >= item.level ? <Check size={20} aria-hidden="true" /> : item.level}</span><span className={styles.studentRowBody}><strong>Level {item.level} · {item.title}</strong><small>{item.minXp} XP</small></span></li>))}</ol>
          </section>
          <p className={styles.studentNotice}>Total {smpLessons.length} latihan. Badge dan level hanya untuk menyemangati, tidak ada hadiah nyata.</p>
        </>
      )}
    </>
  );
}
