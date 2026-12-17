'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, CheckCircle2, Play, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import type { Question } from '@/lib/learning/smp-content';
import styles from './teen.module.css';

const letters = ['A', 'B', 'C'];

export type QuizResult =
  | { ok: true; score: number; completed: boolean; firstTime: boolean; xp: number; bonus: { title: string; xp: number }[]; totalXp: number | null }
  | { ok: false; message: string };

type Props = {
  lesson: { id: string; subject: string; questions: Question[] };
  next: { id: string; title: string } | null;
  base: string; // e.g. /smp/app/belajar
  submit: (id: string, answers: number[]) => Promise<QuizResult>;
  rewards: boolean; // SMP earns XP; SMA only records that the lesson is done
};

// One question at a time with instant feedback. When the last answer is checked, the result is sent
// to the server right away; the server scores it and records it (once per lesson, perfect score only).
export function LessonQuiz({ lesson, next, base, submit, rewards }: Props) {
  const total = lesson.questions.length;
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [shown, setShown] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<QuizResult | null>(null);

  const question = lesson.questions[step];
  const picked = answers[step];
  const finished = result !== null || saving;

  function choose(option: number) {
    if (shown) return;
    const copy = [...answers];
    copy[step] = option;
    setAnswers(copy);
    setShown(true);
  }

  async function nextStep() {
    if (step + 1 < total) { setStep(step + 1); setShown(false); return; }
    setSaving(true);
    try { setResult(await submit(lesson.id, answers)); }
    catch { setResult({ ok: false, message: 'Hasil belum tersimpan. Periksa internetmu, lalu coba lagi.' }); }
    finally { setSaving(false); }
  }

  function restart() { setStep(0); setAnswers([]); setShown(false); setResult(null); setStarted(true); }

  if (!started) {
    return (
      <section className={styles.quiz} aria-labelledby="latihan">
        <div className={styles.quizStart}>
          <h2 id="latihan" style={{ margin: 0, fontSize: 18 }}>Siap latihan?</h2>
          <p>{total} soal pilihan ganda. Setelah memilih, kamu langsung tahu benar atau belum, plus penjelasannya.</p>
          <button type="button" className={styles.go} onClick={() => setStarted(true)}><Play size={18} aria-hidden="true" /> Mulai latihan</button>
        </div>
      </section>
    );
  }

  if (finished) {
    const score = result?.ok ? result.score : answers.filter((a, i) => a === lesson.questions[i].correct).length;
    const perfect = score === total;
    return (
      <section className={styles.quiz} aria-labelledby="hasil" aria-live="polite">
        <div className={styles.result}>
          <div className={styles.score} style={{ ['--p' as string]: Math.round((score / total) * 100) }}><span>{score}/{total}</span></div>
          <h3 id="hasil">{saving ? 'Menyimpan hasil…' : perfect ? 'Sempurna!' : score >= total / 2 ? 'Sedikit lagi!' : 'Ayo coba lagi!'}</h3>
          {result && !result.ok && <p role="alert">{result.message}</p>}
          {result?.ok && (
            <>
              {result.xp > 0 && <span className={styles.gain}><Sparkles size={18} aria-hidden="true" /> +{result.xp} XP</span>}
              {result.bonus.map((b) => <span key={b.title} className={styles.gain}><Sparkles size={18} aria-hidden="true" /> Tantangan {b.title}: +{b.xp} XP</span>)}
              <p>
                {rewards
                  ? perfect
                    ? result.xp > 0 ? 'XP sudah masuk ke akunmu.' : 'Latihan ini sudah pernah kamu selesaikan, jadi XP tidak ditambah lagi. Latihan ulang tetap bagus!'
                    : 'Jawab semua soal dengan benar untuk mendapat XP. Baca lagi materinya, lalu coba lagi.'
                  : perfect
                    ? result.firstTime ? 'Materi ini tercatat selesai. Hanya kamu yang melihat progresmu.' : 'Materi ini sudah selesai sebelumnya. Mengulang tetap bagus untuk mengingat.'
                    : 'Jawab semua soal dengan benar agar materi ini tercatat selesai. Baca lagi materinya, lalu coba lagi.'}
                {rewards && result.totalXp !== null && ` Total XP-mu sekarang ${result.totalXp}.`}
              </p>
            </>
          )}
          <div className={styles.resultActions}>
            {!saving && <button type="button" className={perfect ? styles.ghost : styles.go} onClick={restart}><RotateCcw size={16} aria-hidden="true" /> {perfect ? 'Ulangi' : 'Coba lagi'}</button>}
            {!saving && perfect && next && <Link href={`${base}/${next.id}`} className={styles.go}>Lanjut: {next.title} <ArrowRight size={16} aria-hidden="true" /></Link>}
            {!saving && <Link href={base} className={styles.ghost}>Ke daftar latihan</Link>}
          </div>
        </div>
      </section>
    );
  }

  const right = picked === question.correct;
  return (
    <section className={styles.quiz} aria-labelledby="soal">
      <div className={styles.qHead}><span>Soal {step + 1} dari {total}</span><span>{lesson.subject}</span></div>
      <div className={styles.qBar} aria-hidden="true"><span style={{ width: `${((step + (shown ? 1 : 0)) / total) * 100}%` }} /></div>
      <h2 id="soal" className={styles.question}>{question.question}</h2>
      <ul className={styles.options}>
        {question.options.map((option, index) => {
          const state = shown ? (index === question.correct ? styles.right : index === picked ? styles.wrong : '') : '';
          return (
            <li key={option}>
              <button type="button" className={`${styles.option} ${state}`} onClick={() => choose(index)} disabled={shown} aria-pressed={picked === index}>
                <span className={styles.letter} aria-hidden="true">{letters[index]}</span>{option}
              </button>
            </li>
          );
        })}
      </ul>
      {shown && (
        <p className={`${styles.feedback} ${right ? styles.feedbackOk : styles.feedbackNo}`} role="status">
          {right ? <CheckCircle2 size={16} aria-hidden="true" style={{ display: 'inline', verticalAlign: -3 }} /> : <XCircle size={16} aria-hidden="true" style={{ display: 'inline', verticalAlign: -3 }} />}{' '}
          <strong>{right ? 'Benar!' : `Belum tepat. Jawabannya ${letters[question.correct]}.`}</strong> {question.explanation}
        </p>
      )}
      {shown && (
        <div className={styles.quizNav}>
          <button type="button" className={styles.go} onClick={nextStep}>{step + 1 < total ? 'Soal berikutnya' : 'Lihat hasil'} <ArrowRight size={16} aria-hidden="true" /></button>
        </div>
      )}
    </section>
  );
}
