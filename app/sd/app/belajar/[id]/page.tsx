import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Check, Clock3, FileText, Play, Star } from 'lucide-react';
import { LessonIcon } from '@/components/student-app/lesson-icon';
import { LessonBar } from '@/components/student-app/lesson-bar';
import { LessonBlock } from '@/components/student-app/lesson-blocks';
import { ReadProgress } from '@/components/student-app/read-progress';
import { minutesFor } from '@/components/student-app/lesson-meta';
import { OtherGrade } from '@/components/student-app/other-grade';
import styles from '@/components/student-app/teen.module.css';
import type { QuizId } from '@/lib/learning/content';
import { sdLessons } from '@/lib/learning/sd-lessons';
import { sdVisuals } from '@/lib/learning/sd-visuals';
import { SdVisualFigure } from '@/components/student-app/sd-visual';
import { loadPlan, loadProgress } from '@/lib/learning/server';
import { authedClient } from '@/lib/protection/rpc';

// Same lesson layout as SMP and SMA: top bar, summary card, numbered steps, then the practice button.
export default async function Lesson({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!Object.hasOwn(sdLessons, id)) notFound();
  const lesson = sdLessons[id as QuizId];
  const [progress, plan] = await Promise.all([authedClient(false).then(loadProgress), loadPlan()]);
  if (!plan.quizzes.includes(lesson.id)) return <OtherGrade />;
  const done = progress?.completed_quizzes.includes(lesson.id) ?? false;
  const count = lesson.questions.length;
  const last = lesson.cards.length - 1;
  const visuals = sdVisuals[lesson.id];

  return (
    <>
      <LessonBar app="SD" back="/sd/app/belajar" backLabel="Kembali ke Belajar" title={lesson.subject} chips={<>
        <ReadProgress target="materi-inti" className={styles.readChip} />
        {done ? <span className={styles.done}><Check size={12} aria-hidden="true" /> Selesai</span> : <span className={styles.xp}><Star size={12} aria-hidden="true" /> +10 XP</span>}
      </>} />

      <section className={styles.lessonCard} aria-labelledby="judul">
        <span className={`${styles.icon} ${styles.iconLg} ${styles.t_blue}`} aria-hidden="true"><LessonIcon lesson={lesson} size={48} /></span>
        <div>
          <h2 id="judul">{lesson.title}</h2>
          <p>{lesson.lead}</p>
          <div className={styles.lessonChips}>
            {!done && <span className={styles.xp}><Star size={12} aria-hidden="true" /> +10 XP jika semua benar</span>}
            <span className={styles.chip}><FileText size={12} aria-hidden="true" /> {count} soal</span>
            <span className={styles.chip}><Clock3 size={12} aria-hidden="true" /> ±{minutesFor(count)} menit</span>
          </div>
        </div>
      </section>

      <section id="materi-inti" className={styles.section} aria-labelledby="materi">
        <div className={styles.sectionHead}><h2 id="materi">Yuk, pelajari dulu</h2><small>{lesson.cards.length} langkah</small></div>
        <ol className={styles.stepList}>
          {lesson.cards.map((card, i) => (
            <li key={card.title} className={styles.stepCard}>
              <span className={styles.stepNo} aria-hidden="true">{i + 1}</span>
              <div className={styles.stepBody}>
                <h3>{card.title}</h3>
                <p>{card.text}</p>
                {i !== last && visuals.filter((v) => v.after === i).map((v) => <SdVisualFigure key={v.title} item={v} />)}
                {i === last && lesson.example && <LessonBlock block={{ kind: 'examples', label: lesson.example.title, items: [{ tag: 'Contoh', text: lesson.example.text }] }} />}
                {i === last && visuals.filter((v) => v.after === i).map((v) => <SdVisualFigure key={v.title} item={v} />)}
                {i === last && <LessonBlock block={{ kind: 'tip', text: `**Ingat ya!** ${lesson.remember}` }} />}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.practiceCta} aria-labelledby="latihan">
        <span className={styles.practiceIcon} aria-hidden="true"><Play size={22} /></span>
        <h2 id="latihan">Siap latihan?</h2>
        <p>{count} soal pilihan ganda. Setelah memilih jawaban, kamu langsung tahu benar atau belum, lengkap dengan penjelasannya.</p>
        <Link href={`/sd/app/belajar/${lesson.id}/kuis`} className={styles.practiceGo}><Play size={16} aria-hidden="true" fill="currentColor" /> {done ? 'Latihan lagi' : 'Mulai latihan'}</Link>
      </section>
    </>
  );
}
