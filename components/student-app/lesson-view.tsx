import Link from 'next/link';
import { Check, CircleCheck, ChevronLeft, Clock3, FileText, Star } from 'lucide-react';
import { LessonIcon, minutesFor, type LessonId } from './lesson-meta';
import { LessonBalance } from './lesson-balance';
import { ReadProgress } from './read-progress';
import { lessonViews, stepsFor, type StepBlock } from '@/lib/learning/lesson-steps';
import styles from './teen.module.css';

// Text with **bold** parts.
function Rich({ text }: { text: string }) {
  return <>{text.split(/(\*\*[^*]+\*\*)/).map((part, i) => part.startsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part)}</>;
}

// A formula with the variable and the equals sign highlighted. Screen readers get the plain text.
function Formula({ value }: { value: string }) {
  const tokens = value.split(/(\s+)/).filter((t) => t.trim()).flatMap((t) => t.split(/(x)/).filter(Boolean));
  return (
    <span className={styles.formula}>
      <span className={styles.sr}>{value}</span>
      <span aria-hidden="true">
        {tokens.map((t, i) => <span key={i} className={t === 'x' ? styles.fVar : t === '=' ? styles.fEq : undefined}>{t}</span>)}
      </span>
    </span>
  );
}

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
      <div className={styles.lessonBar}>
        <Link href={back} className={styles.lessonBack} aria-label="Kembali ke Belajar"><ChevronLeft size={20} aria-hidden="true" /></Link>
        <div className={styles.lessonBarTitle}>
          <small>SAVORA {app} · Belajar</small>
          <h1>{lesson.subject}</h1>
        </div>
        <div className={styles.lessonBarChips}>
          <ReadProgress target="materi-inti" className={styles.readChip} />
          {done ? <span className={styles.done}><Check size={12} aria-hidden="true" /> Selesai</span> : rewards && <span className={styles.xp}><Star size={12} aria-hidden="true" /> +10 XP</span>}
        </div>
      </div>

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
    </>
  );
}
