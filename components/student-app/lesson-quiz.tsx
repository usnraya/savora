'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronRight, RotateCcw, Sparkles, Star, X } from 'lucide-react';
import type { QuizDisplay } from '@/lib/learning/lesson-steps';
import { LessonBar } from './lesson-bar';
import { Formula, Rich } from './formula';
import styles from './teen.module.css';

const letters = ['A', 'B', 'C', 'D'];
// SD questions have three options, SMP and SMA four; the server checks the answers either way.
type PracticeQuestion = { question: string; options: readonly string[]; correct: number; explanation: string };

export type QuizResult =
  | { ok: true; score: number; completed: boolean; firstTime: boolean; xp: number; bonus: { title: string; xp: number }[]; totalXp: number | null }
  | { ok: false; message: string };

type Props = {
  app: 'SD' | 'SMP' | 'SMA';
  lesson: { id: string; subject: string; questions: PracticeQuestion[] };
  intro?: { title: string; text: string }; // reading text shown with every question (SD stories)
  title: string; // short practice name, e.g. "PLSV"
  display?: QuizDisplay[];
  next: { id: string; title: string } | null;
  base: string; // e.g. /smp/app/belajar
  submit: (id: string, answers: number[]) => Promise<QuizResult>;
  rewards: boolean; // SMP earns XP; SMA only records that the lesson is done
};

// Practice on its own screen: one question at a time with instant feedback, then a result card. When
// the last answer is checked the answers go to the server, which scores and records them. XP shown
// here is only what the server actually gave.
export function LessonQuiz({ app, lesson, intro, title, display, next, base, submit, rewards }: Props) {
  const total = lesson.questions.length;
  const materi = `${base}/${lesson.id}`;
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [shown, setShown] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<QuizResult | null>(null);

  const finished = result !== null || saving;
  const question = lesson.questions[step];
  const view = display?.[step] ?? null;
  const picked = answers[step];

  function choose(option: number) {
    if (shown) return;
    const copy = [...answers];
    copy[step] = option;
    setAnswers(copy);
    setShown(true);
  }

  async function nextStep() {
    if (step + 1 < total) { setStep(step + 1); setShown(false); window.scrollTo({ top: 0 }); return; }
    setSaving(true);
    try { setResult(await submit(lesson.id, answers)); }
    catch { setResult({ ok: false, message: 'Hasil belum tersimpan. Periksa internetmu, lalu coba lagi.' }); }
    finally { setSaving(false); window.scrollTo({ top: 0 }); }
  }

  function restart() { setStep(0); setAnswers([]); setShown(false); setResult(null); window.scrollTo({ top: 0 }); }

  const chips = (
    <>
      <span className={styles.readChip}><span aria-hidden="true" /> Mode latihan</span>
      {rewards && <span className={styles.xp}><Star size={12} aria-hidden="true" /> +10 XP</span>}
    </>
  );

  if (finished) {
    const score = result?.ok ? result.score : answers.filter((a, i) => a === lesson.questions[i].correct).length;
    const perfect = score === total;
    const accuracy = Math.round((score / total) * 100);
    const gained = result?.ok ? result.xp : 0;
    return (
      <>
        <LessonBar app={app} back={materi} backLabel="Kembali ke materi" title="Hasil latihan" chips={chips} progress={100} />
        <section className={styles.resultCard} aria-labelledby="hasil" aria-live="polite">
          {result?.ok && (
            rewards
              ? gained > 0
                ? <span className={`${styles.resultBadge} ${styles.resultGold}`}><Star size={18} aria-hidden="true" fill="currentColor" /> +{gained} XP diperoleh!</span>
                : <span className={styles.resultBadge}><Star size={18} aria-hidden="true" /> {perfect ? 'XP sudah pernah diambil' : 'Belum dapat XP'}</span>
              : <span className={`${styles.resultBadge} ${perfect ? styles.resultGood : ''}`}><Check size={18} aria-hidden="true" /> {perfect ? 'Materi tercatat selesai' : 'Belum tercatat selesai'}</span>
          )}
          <h2 id="hasil">{saving ? 'Menyimpan hasil…' : perfect ? 'Sempurna! Hebat sekali!' : score >= total / 2 ? 'Kerja bagus, terus berlatih!' : 'Ayo coba lagi!'}</h2>
          {result && !result.ok && <p role="alert" className={styles.resultError}>{result.message}</p>}
          {result?.ok && (
            <p className={styles.resultText}>
              {rewards
                ? perfect
                  ? gained > 0 ? 'XP sudah masuk ke akunmu.' : 'Latihan ini sudah pernah kamu selesaikan, jadi XP tidak ditambah lagi. Latihan ulang tetap bagus!'
                  : 'Coba ulangi supaya semua benar dan dapatkan +10 XP. Baca lagi materinya kalau perlu.'
                : perfect
                  ? result.firstTime ? 'Materi ini tercatat selesai. Hanya kamu yang melihat progresmu.' : 'Materi ini sudah selesai sebelumnya. Mengulang tetap bagus untuk mengingat.'
                  : 'Jawab semua soal dengan benar agar materi ini tercatat selesai. Baca lagi materinya, lalu coba lagi.'}
              {rewards && result.totalXp !== null && ` Total XP-mu sekarang ${result.totalXp}.`}
            </p>
          )}
          {result?.ok && result.bonus.map((b) => <span key={b.title} className={`${styles.resultBadge} ${styles.resultGold}`}><Sparkles size={16} aria-hidden="true" /> Tantangan {b.title}: +{b.xp} XP</span>)}
          {!saving && (
            <dl className={styles.resultStats}>
              <div><dt>Benar</dt><dd>{score}/{total}</dd></div>
              <div><dt>Akurasi</dt><dd className={styles.resultAccuracy}>{accuracy}%</dd></div>
            </dl>
          )}
          {!saving && (
            <div className={styles.resultActions}>
              <button type="button" className={perfect ? styles.ghost : styles.go} onClick={restart}><RotateCcw size={16} aria-hidden="true" /> Ulangi latihan</button>
              {perfect && next
                ? <Link href={`${base}/${next.id}`} className={styles.go}>Lanjut: {next.title} <ArrowRight size={16} aria-hidden="true" /></Link>
                : <Link href={materi} className={styles.ghost}>Kembali ke materi</Link>}
            </div>
          )}
        </section>
      </>
    );
  }

  const right = picked === question.correct;
  return (
    <>
      <LessonBar app={app} back={materi} backLabel="Kembali ke materi" title={`Latihan ${title}`} chips={chips} progress={((step + 1) / total) * 100} />
      <div className={styles.quizTop}>
        <Link href={materi} className={styles.quizBack}><ArrowLeft size={16} aria-hidden="true" /> Kembali ke materi</Link>
        <span className={styles.quizCount}>Soal {step + 1} dari {total}</span>
      </div>
      <div className={styles.quizBar} aria-hidden="true"><span style={{ width: `${((step + 1) / total) * 100}%` }} /></div>

      {intro && (
        <section className={styles.quizExample} aria-label="Bacaan untuk kuis">
          <p className={styles.quizIntroTitle}>{intro.title}</p>
          <p>{intro.text}</p>
        </section>
      )}
      <section className={styles.quizCard} aria-labelledby="soal">
        <p className={styles.quizKind}>Pilihan ganda</p>
        <h2 id="soal" className={styles.quizPrompt}>{view?.prompt ?? question.question}</h2>
        {view?.formula && <div className={styles.quizFormula}><Formula value={view.formula} className={styles.formulaPlain} /></div>}
        {view?.example && (
          <figure className={styles.quizExample}>
            <figcaption>{view.example.label}</figcaption>
            <blockquote><Rich text={view.example.text} /></blockquote>
          </figure>
        )}
        <div role="group" aria-labelledby="soal">
        <ul className={styles.quizOptions}>
          {question.options.map((option, index) => {
            const state = shown ? (index === question.correct ? styles.optRight : index === picked ? styles.optWrong : styles.optDim) : '';
            return (
              <li key={option}>
                <button type="button" className={`${styles.quizOption} ${state}`} onClick={() => choose(index)} disabled={shown} aria-pressed={picked === index}>
                  <span className={styles.quizLetter} aria-hidden="true">{letters[index]}</span>{option}
                </button>
              </li>
            );
          })}
        </ul>
        </div>
        {shown && (
          <div className={`${styles.quizFeedback} ${right ? styles.fbRight : styles.fbWrong}`} role="status">
            <span className={styles.fbIcon} aria-hidden="true">{right ? <Check size={14} strokeWidth={3} /> : <X size={14} strokeWidth={3} />}</span>
            <div>
              <strong>{right ? 'Jawabanmu benar!' : `Belum tepat, jawabannya ${letters[question.correct]}. Yuk cek pembahasannya!`}</strong>
              <p>{question.explanation}</p>
            </div>
          </div>
        )}
        {shown && (
          <div className={styles.quizNext}>
            <button type="button" className={styles.go} onClick={nextStep}>{step + 1 < total ? 'Soal berikutnya' : 'Lihat hasil akhir'} <ChevronRight size={16} aria-hidden="true" /></button>
          </div>
        )}
      </section>
    </>
  );
}
