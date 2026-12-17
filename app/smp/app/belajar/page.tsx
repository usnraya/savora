import Link from 'next/link';
import { ArrowRight, Check, Sparkles, Trophy } from 'lucide-react';
import { StudentTitle } from '@/components/student-app/student-ui';
import { LessonIcon, lessonMeta, minutesFor } from '@/components/student-app/lesson-meta';
import styles from '@/components/student-app/teen.module.css';
import { loadSmpProgress } from '@/lib/learning/smp-server';
import { smpLessons, smpLevelTitle, type Lesson } from '@/lib/learning/smp-content';
import { authedClient } from '@/lib/protection/rpc';

export const dynamic = 'force-dynamic';

function LessonCard({ lesson, done }: { lesson: Lesson; done: boolean }) {
  return (
    <li>
      <Link href={`/smp/app/belajar/${lesson.id}`} className={styles.lesson}>
        <LessonIcon id={lesson.id} />
        <span><strong>{lesson.subject}</strong><br /><small>{lesson.title}</small></span>
        <span className={styles.lessonFoot}>
          {done ? <span className={styles.done}><Check size={12} aria-hidden="true" /> Selesai</span> : <span className={styles.xp}>+10 XP</span>}
          <span className={styles.time}>{lesson.questions.length} soal · {minutesFor(lesson.questions.length)} mnt</span>
        </span>
      </Link>
    </li>
  );
}

export default async function Learn() {
  const progress = await loadSmpProgress(await authedClient(false));
  const done = new Set(progress?.completed_quizzes ?? []);
  const finished = smpLessons.filter((l) => done.has(l.id)).length;
  const next = smpLessons.find((l) => !done.has(l.id)) ?? null;
  const mapel = smpLessons.filter((l) => lessonMeta[l.id].group === 'mapel');
  const hidup = smpLessons.filter((l) => lessonMeta[l.id].group === 'hidup');
  return (
    <>
      <StudentTitle title="Belajar" subtitle="Materi singkat, lalu latihan. Pelan-pelan saja." />

      <section className={styles.progress} aria-labelledby="progres">
        <h2 id="progres">{finished === smpLessons.length ? 'Semua latihan selesai!' : `${finished} dari ${smpLessons.length} latihan selesai`}</h2>
        <p>{progress ? `Level ${progress.level} · ${smpLevelTitle(progress.level)}` : 'Selesaikan latihan untuk naik level.'}</p>
        <div className={styles.bar} aria-hidden="true"><span style={{ width: `${(finished / smpLessons.length) * 100}%` }} /></div>
        <div className={styles.progressStats}>
          <span><Sparkles size={14} aria-hidden="true" style={{ display: 'inline', verticalAlign: -2 }} /> {progress?.total_xp ?? 0} XP</span>
          <Link href="/smp/app/progres" className={styles.progressLink}>Lihat progres dan rank</Link>
        </div>
      </section>

      {next ? (
        <section className={styles.spot} aria-labelledby="lanjut">
          <LessonIcon id={next.id} large />
          <div>
            <small id="lanjut">{finished === 0 ? 'Mulai dari sini' : 'Lanjutkan'}</small>
            <strong>{next.title}</strong>
            <span className={styles.meta}>{next.subject} · {next.questions.length} soal · ±{minutesFor(next.questions.length)} menit</span>
          </div>
          <Link href={`/smp/app/belajar/${next.id}`} className={styles.go} aria-label={`Mulai ${next.title}`}>Mulai <ArrowRight size={16} aria-hidden="true" /></Link>
        </section>
      ) : (
        <section className={styles.spot} aria-label="Semua selesai">
          <span className={`${styles.icon} ${styles.iconLg} ${styles.t_orange}`} aria-hidden="true"><Trophy size={28} /></span>
          <div><strong>Keren, semua latihan sudah kamu kuasai.</strong><span className={styles.meta}>Ulangi kapan saja untuk mengingat lagi. Materi baru akan muncul di sini.</span></div>
        </section>
      )}

      <section className={styles.section} aria-labelledby="mapel">
        <div className={styles.sectionHead}><h2 id="mapel">Mata pelajaran</h2><small>Kelas 7–9</small></div>
        <ul className={styles.grid}>{mapel.map((l) => <LessonCard key={l.id} lesson={l} done={done.has(l.id)} />)}</ul>
      </section>

      <section className={styles.section} aria-labelledby="hidup">
        <div className={styles.sectionHead}><h2 id="hidup">Hidup dan dunia digital</h2><small>Bekal sehari-hari</small></div>
        <ul className={styles.grid}>{hidup.map((l) => <LessonCard key={l.id} lesson={l} done={done.has(l.id)} />)}</ul>
      </section>
    </>
  );
}
