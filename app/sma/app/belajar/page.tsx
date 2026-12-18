import Link from 'next/link';
import { ArrowRight, Check, ChevronRight, Clock3, Sparkles, Trophy, UsersRound } from 'lucide-react';
import { StudentTitle } from '@/components/student-app/student-ui';
import { LessonIcon, lessonMeta, minutesFor } from '@/components/student-app/lesson-meta';
import styles from '@/components/student-app/teen.module.css';
import { smaLessons, smaLevelTitle, smaXpPerLesson, type SmaLesson } from '@/lib/learning/sma-content';
import { loadSmaProgress } from '@/lib/learning/sma-server';
import { authedClient } from '@/lib/protection/rpc';

export const dynamic = 'force-dynamic';

function LessonCard({ lesson, done }: { lesson: SmaLesson; done: boolean }) {
  return (
    <li>
      <Link href={`/sma/app/belajar/${lesson.id}`} className={`${styles.lesson} ${styles.lessonRow}`}>
        <LessonIcon id={lesson.id} />
        <span className={styles.lessonText}>
          <strong>{lesson.subject}</strong>
          <small>{lesson.title}</small>
          <span className={styles.time}>{lesson.questions.length} soal · {minutesFor(lesson.questions.length)} mnt</span>
        </span>
        {done ? <span className={styles.done}><Check size={12} aria-hidden="true" /> Selesai</span> : <span className={styles.xp}>+{smaXpPerLesson} XP</span>}
      </Link>
    </li>
  );
}

export default async function Learn() {
  const progress = await loadSmaProgress(await authedClient(false));
  const done = new Set(progress?.completed_quizzes ?? []);
  const finished = smaLessons.filter((l) => done.has(l.id)).length;
  const next = smaLessons.find((l) => !done.has(l.id)) ?? null;
  const mapel = smaLessons.filter((l) => lessonMeta[l.id].group === 'mapel');
  const hidup = smaLessons.filter((l) => lessonMeta[l.id].group === 'hidup');
  return (
    <>
      <StudentTitle title="Belajar" subtitle="Ringkasan materi, lalu cek pemahaman. Sesuai ritmemu." />

      <section className={styles.progress} aria-labelledby="progres">
        <h2 id="progres">{finished === smaLessons.length ? 'Semua materi selesai!' : `${finished} dari ${smaLessons.length} materi selesai`}</h2>
        <p><Sparkles size={14} aria-hidden="true" style={{ display: 'inline', verticalAlign: -2 }} /> {progress?.total_xp ?? 0} XP{progress ? ` · Level ${progress.level} ${smaLevelTitle(progress.level)}` : ''} · <Link href="/sma/app/progres">Lihat rank kelas <ChevronRight size={13} aria-hidden="true" style={{ display: 'inline', verticalAlign: -2 }} /></Link></p>
        <div className={styles.bar} aria-hidden="true"><span style={{ width: `${(finished / smaLessons.length) * 100}%` }} /></div>
      </section>

      {next ? (
        <section className={styles.section} aria-labelledby="lanjut">
          <h2 id="lanjut" className={styles.kicker}>{finished === 0 ? 'Mulai dari sini' : 'Lanjutkan belajar'}</h2>
          <div className={styles.spot}>
            <LessonIcon id={next.id} large />
            <div>
              <span className={`${styles.topic} ${styles[lessonMeta[next.id].tone]}`}>{next.subject}</span>
              <strong>{next.title}</strong>
              <span className={styles.meta}>{next.questions.length} soal · <Clock3 size={13} aria-hidden="true" className={styles.inlineIcon} /> ±{minutesFor(next.questions.length)} menit · +{smaXpPerLesson} XP</span>
            </div>
            <Link href={`/sma/app/belajar/${next.id}`} className={styles.go} aria-label={`Mulai ${next.title}`}>Mulai <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </section>
      ) : (
        <section className={styles.spot} aria-label="Semua selesai">
          <span className={`${styles.icon} ${styles.iconLg} ${styles.t_orange}`} aria-hidden="true"><Trophy size={28} /></span>
          <div><strong>Semua materi sudah kamu kuasai.</strong><span className={styles.meta}>Ulangi kapan saja untuk mengingat lagi.</span></div>
        </section>
      )}

      <section className={styles.section} aria-labelledby="mapel">
        <div className={styles.sectionHead}><h2 id="mapel">Mata pelajaran</h2><span className={styles.pill}>Kelas 10–12</span></div>
        <ul className={`${styles.grid} ${styles.lessonGrid}`}>{mapel.map((l) => <LessonCard key={l.id} lesson={l} done={done.has(l.id)} />)}</ul>
      </section>

      <section className={styles.section} aria-labelledby="hidup">
        <div className={styles.sectionHead}><h2 id="hidup">Hidup dan dunia digital</h2><span className={styles.pill}>Bekal sehari-hari</span></div>
        <ul className={`${styles.grid} ${styles.lessonGrid}`}>{hidup.map((l) => <LessonCard key={l.id} lesson={l} done={done.has(l.id)} />)}</ul>
      </section>

      <section className={styles.spot} aria-labelledby="circle">
        <span className={`${styles.icon} ${styles.t_purple}`} aria-hidden="true"><UsersRound size={22} /></span>
        <div><strong id="circle">Masih bingung?</strong><span className={styles.meta}>Tanyakan di Study Circle. Teman bantu jawab, moderator memeriksa dulu.</span></div>
        <Link href="/sma/app/komunitas" className={styles.ghost}>Tanya</Link>
      </section>
    </>
  );
}
