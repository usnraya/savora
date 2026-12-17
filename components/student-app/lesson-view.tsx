import Link from 'next/link';
import { Check, CircleCheck, Clock3, FileText, Play, Star } from 'lucide-react';
import { LessonIcon, minutesFor, type LessonId } from './lesson-meta';
import { LessonBalance } from './lesson-balance';
import { ReadProgress } from './read-progress';
import { LessonBar } from './lesson-bar';
import { Formula, Rich } from './formula';
import { lessonViews, stepsFor, type StepBlock } from '@/lib/learning/lesson-steps';
import styles from './teen.module.css';

function Block({ block }: { block: StepBlock }) {
  if (block.kind === 'formula') {
    return <div className={styles.formulaBox}><span className={styles.formulaLabel}>{block.label}</span><Formula value={block.formula} /></div>;
  }
  if (block.kind === 'balance') return <LessonBalance />;
  return (
    <div className={styles.solve}>
      <ol>
        {block.steps.map((step, i) => (
          <li key={step.title}>
            <span className={styles.solveNo} aria-hidden="true">{i + 1}</span>
            <span className={styles.solveText}><small>Langkah {i + 1}</small><strong>{step.title}</strong></span>
            <Formula value={step.formula} />
          </li>
        ))}
      </ol>
      <p className={styles.solveCheck}><CircleCheck size={18} aria-hidden="true" /> {block.check}</p>
    </div>
  );
}

type Props = {
  app: 'Connect' | 'Rise';
  back: string;
  lesson: { id: LessonId; title: string; subject: string; summary: string; material: string[]; questions: unknown[] };
  done: boolean;
  rewards: boolean;
};

// Lesson page: top bar with reading progress, a summary card, then the material as numbered steps.
export function LessonView({ app, back, lesson, done, rewards }: Props) {
  const steps = stepsFor(lesson.id, lesson.material);
  const summary = lessonViews[lesson.id]?.summary ?? lesson.summary;
  const minutes = minutesFor(lesson.questions.length);
  return (
    <>
      <LessonBar app={app} back={back} backLabel="Kembali ke Belajar" title={lesson.subject} chips={<>
        <ReadProgress target="materi-inti" className={styles.readChip} />
        {done ? <span className={styles.done}><Check size={12} aria-hidden="true" /> Selesai</span> : rewards && <span className={styles.xp}><Star size={12} aria-hidden="true" /> +10 XP</span>}
      </>} />

      <section className={styles.lessonCard} aria-labelledby="judul">
        <LessonIcon id={lesson.id} large />
        <div>
          <h2 id="judul">{lesson.title}</h2>
          <p><Rich text={summary} /></p>
          <div className={styles.lessonChips}>
            {rewards && !done && <span className={styles.xp}><Star size={12} aria-hidden="true" /> +10 XP jika semua benar</span>}
            <span className={styles.chip}><FileText size={12} aria-hidden="true" /> {lesson.questions.length} soal</span>
            <span className={styles.chip}><Clock3 size={12} aria-hidden="true" /> ±{minutes} menit</span>
          </div>
        </div>
      </section>

      <section id="materi-inti" className={styles.section} aria-labelledby="materi">
        <div className={styles.sectionHead}><h2 id="materi">Materi Inti</h2><small>{steps.length} langkah mudah dipahami</small></div>
        <ol className={styles.stepList}>
          {steps.map((step, i) => (
            <li key={step.title} className={styles.stepCard}>
              <span className={styles.stepNo} aria-hidden="true">{i + 1}</span>
              <div className={styles.stepBody}>
                <h3>{step.title}</h3>
                <p><Rich text={step.text} /></p>
                {step.block && <Block block={step.block} />}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.practiceCta} aria-labelledby="latihan">
        <span className={styles.practiceIcon} aria-hidden="true"><Play size={22} /></span>
        <h2 id="latihan">Siap latihan?</h2>
        <p>{lesson.questions.length} soal pilihan ganda. Setelah memilih jawaban, kamu langsung tahu benar atau belum, lengkap dengan penjelasannya.</p>
        <Link href={`${back}/${lesson.id}/latihan`} className={styles.practiceGo}><Play size={16} aria-hidden="true" fill="currentColor" /> Mulai latihan</Link>
      </section>
    </>
  );
}
