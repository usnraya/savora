import Link from 'next/link';
import { ArrowRight, Check, Clock3, Sparkles, Trophy } from 'lucide-react';
import { StudentTitle } from '@/components/student-app/student-ui';
import { LessonIcon } from '@/components/student-app/lesson-icon';
import { minutesFor } from '@/components/student-app/lesson-meta';
import styles from '@/components/student-app/teen.module.css';
import { levelTitle, type QuizId } from '@/lib/learning/content';
import { sdLessons, specialOrder, subjectOrder } from '@/lib/learning/sd-lessons';
import { loadPlan, loadProgress } from '@/lib/learning/server';
import { authedClient } from '@/lib/protection/rpc';

function LessonCard({ id, done }: { id: QuizId; done: boolean }) {
  const lesson = sdLessons[id];
  return (
    <li>
      <Link href={`/sd/app/belajar/${id}`} className={`${styles.lesson} ${styles.lessonRow}`}>
        <span className={`${styles.icon} ${styles.sdIcon}`} aria-hidden="true"><LessonIcon lesson={lesson} size={46} /></span>
        <span className={styles.lessonText}>
          <strong>{lesson.subject}</strong>
          <small>{lesson.title}</small>
          <span className={styles.time}>{lesson.questions.length} soal · {minutesFor(lesson.questions.length)} mnt</span>
        </span>
        {done ? <span className={styles.done}><Check size={12} aria-hidden="true" /> Selesai</span> : <span className={styles.xp}>+10 XP</span>}
      </Link>
    </li>
  );
}

// Same layout as SMP and SMA Belajar. Only the lessons of the student's grade, as listed by the database.
export default async function Learn() {
  const [progress, plan] = await Promise.all([authedClient(false).then(loadProgress), loadPlan()]);
  const done = new Set(progress?.completed_quizzes ?? []);
  const mapel = subjectOrder.filter((id) => plan.quizzes.includes(id));
  const pilihan = specialOrder.filter((id) => plan.quizzes.includes(id));
  const all = [...mapel, ...pilihan];
  const finished = all.filter((id) => done.has(id)).length;
  const next = all.find((id) => !done.has(id)) ?? null;
  const grade = plan.grade ? `Kelas ${plan.grade}` : 'Kelasmu';

  return (
    <>
      <StudentTitle title="Belajar" subtitle="Baca materinya, lalu kerjakan latihannya." />

      <section className={styles.progress} aria-labelledby="progres">
        <p className={styles.kicker}>{plan.grade ? `MATERI KELAS ${plan.grade}` : 'MATERI BELAJAR'}</p>
        <h2 id="progres">{all.length > 0 && finished === all.length ? 'Semua latihan selesai!' : `${finished} dari ${all.length} latihan selesai`}</h2>
        <p>{progress ? `Level ${progress.level} · ${levelTitle(progress.level)}` : 'Selesaikan latihan untuk naik level.'}</p>
        <div className={styles.bar} aria-hidden="true"><span style={{ width: `${all.length ? (finished / all.length) * 100 : 0}%` }} /></div>
        <div className={styles.progressStats}>
          <span><Sparkles size={14} aria-hidden="true" style={{ display: 'inline', verticalAlign: -2 }} /> {progress?.total_xp ?? 0} XP</span>
          <Link href="/sd/app/prestasi" className={styles.progressLink}>Lihat prestasi</Link>
        </div>
      </section>

      {all.length === 0 && <p className={styles.meta} role="status">Materi untuk kelasmu sedang disiapkan. Mampir lagi nanti, ya.</p>}

      {next ? (
        <section className={styles.section} aria-labelledby="lanjut">
          <h2 id="lanjut" className={styles.kicker}>{finished === 0 ? 'Mulai dari sini' : 'Lanjutkan belajar'}</h2>
          <div className={styles.spot}>
            <span className={`${styles.icon} ${styles.iconLg} ${styles.sdIcon}`} aria-hidden="true"><LessonIcon lesson={sdLessons[next]} size={60} /></span>
            <div>
              <span className={`${styles.topic} ${styles.t_blue}`}>{sdLessons[next].subject}</span>
              <strong>{sdLessons[next].title}</strong>
              <span className={styles.meta}>{sdLessons[next].questions.length} soal · <Clock3 size={13} aria-hidden="true" className={styles.inlineIcon} /> ±{minutesFor(sdLessons[next].questions.length)} menit · +10 XP</span>
            </div>
            <Link href={`/sd/app/belajar/${next}`} className={styles.go} aria-label={`Mulai ${sdLessons[next].title}`}>Mulai <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </section>
      ) : all.length > 0 && (
        <section className={styles.spot} aria-label="Semua selesai">
          <span className={`${styles.icon} ${styles.iconLg} ${styles.t_orange}`} aria-hidden="true"><Trophy size={28} /></span>
          <div><strong>Keren, semua latihan sudah kamu kuasai.</strong><span className={styles.meta}>Ulangi kapan saja untuk mengingat lagi.</span></div>
        </section>
      )}

      {mapel.length > 0 && (
        <section className={styles.section} aria-labelledby="mapel">
          <div className={styles.sectionHead}><h2 id="mapel">Mata pelajaran</h2><span className={styles.pill}>{grade}</span></div>
          <ul className={`${styles.grid} ${styles.lessonGrid}`}>{mapel.map((id) => <LessonCard key={id} id={id} done={done.has(id)} />)}</ul>
        </section>
      )}
      {pilihan.length > 0 && (
        <section className={styles.section} aria-labelledby="pilihan">
          <div className={styles.sectionHead}><h2 id="pilihan">Belajar aman</h2><span className={styles.pill}>Bekal sehari-hari</span></div>
          <ul className={`${styles.grid} ${styles.lessonGrid}`}>{pilihan.map((id) => <LessonCard key={id} id={id} done={done.has(id)} />)}</ul>
        </section>
      )}
    </>
  );
}
