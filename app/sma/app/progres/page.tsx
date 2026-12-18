import { Check } from 'lucide-react';
import { StudentEmpty, StudentFlash, StudentTitle } from '@/components/student-app/student-ui';
import styles from '@/components/student-app/app.module.css';
import { loadSmaProgress } from '@/lib/learning/sma-server';
import { smaLessons, smaLevelTitle, smaLevels, smaXpPerLesson } from '@/lib/learning/sma-content';
import { authedClient, call } from '@/lib/protection/rpc';
import { RankList, scopeIds, type RankData } from '@/components/student-app/rank-list';
import { pick } from '@/components/student-app/ui';

export const dynamic = 'force-dynamic';

export default async function Progress({ searchParams }: { searchParams: Promise<{ pesan?: string; wilayah?: string; lihat?: string }> }) {
  const { pesan, wilayah, lihat } = await searchParams;
  const client = await authedClient(false);
  const [progress, ranked] = await Promise.all([
    loadSmaProgress(client),
    call<RankData>(client, 'learning_rank', { p_scope: pick(wilayah, scopeIds) }),
  ]);
  const span = progress && progress.next_level_xp !== null ? progress.next_level_xp - progress.level_min_xp : 1;
  const done = progress ? (progress.next_level_xp === null ? 1 : progress.total_xp - progress.level_min_xp) : 0;
  return (
    <>
      <StudentTitle title="Level dan rank" back="/sma/app" subtitle="XP dari materi yang kamu kuasai, dan rank kelasmu." />
      <StudentFlash code={pesan} />
      {!progress ? <StudentEmpty>Progresmu belum bisa dibuka sekarang. Coba lagi sebentar, ya.</StudentEmpty> : (
        <>
          <section className={styles.studentCard} aria-labelledby="level"><h2 id="level">Level {progress.level} · {smaLevelTitle(progress.level)}</h2>
            <p><strong>{progress.total_xp} XP</strong>{progress.next_level_xp !== null && ` · ${progress.next_level_xp - progress.total_xp} XP lagi ke level berikutnya`}</p>
            <div className={styles.studentMeter} role="progressbar" aria-label="Menuju level berikutnya" aria-valuemin={0} aria-valuemax={span} aria-valuenow={Math.min(done, span)}><span style={{ width: `${Math.min(100, Math.round((done / span) * 100))}%` }} /></div>
            <p>{progress.completed_quizzes.length} dari {smaLessons.length} materi dikuasai. Setiap materi yang semua jawabannya benar memberi {smaXpPerLesson} XP, satu kali.</p>
          </section>
          <section className={styles.studentSection} aria-labelledby="rank"><h2 id="rank">Rank</h2>
            <RankList data={ranked.ok ? ranked.data : null} base="/sma/app/progres" back="/sma/app/progres" expanded={lihat === 'semua'} />
          </section>
          <section className={styles.studentSection} aria-labelledby="tangga"><h2 id="tangga">Tangga level</h2>
            <ol className={styles.studentList}>{smaLevels.map((item) => (<li key={item.level} className={styles.studentRow} aria-current={progress.level === item.level ? 'step' : undefined} style={progress.level === item.level ? { borderColor: '#1e5be0' } : undefined}><span className={styles.studentRowIcon}>{progress.level >= item.level ? <Check size={20} aria-hidden="true" /> : item.level}</span><span className={styles.studentRowBody}><strong>Level {item.level} · {item.title}</strong><small>{item.minXp} XP</small></span></li>))}</ol>
          </section>
          <p className={styles.studentNotice}>Level dan rank hanya untuk menyemangati, tidak ada hadiah nyata. Kamu bisa menyembunyikan diri dari rank kapan saja.</p>
        </>
      )}
    </>
  );
}
