'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, RotateCcw, X } from 'lucide-react';
import { submitQuiz, type QuizResult } from '@/app/sd/progres/actions';
import type { QuizId } from '@/lib/learning/content';
import type { SdQuestion } from '@/lib/learning/sd-lessons';
import { Sticker } from './kids';
import styles from './app.module.css';

const letters = ['A', 'B', 'C'];

// One question at a time, instant feedback, then a result screen.
// With `saveAs`, a perfect run is sent to the server, which re-grades it and decides the XP.
export function SdQuiz({ questions, saveAs, backHref, backLabel, onRestart }: {
  questions: SdQuestion[];
  saveAs?: QuizId;
  backHref: string;
  backLabel: string;
  onRestart?: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<QuizResult | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);

  const current = questions[index];
  const picked = answers[index];
  const revealed = picked !== undefined;
  const score = answers.filter((answer, i) => answer === questions[i]?.correct).length;
  const perfect = done && score === questions.length;

  useEffect(() => { if (revealed) nextRef.current?.focus(); }, [revealed]);
  useEffect(() => { if (done) resultRef.current?.focus(); }, [done]);

  function choose(option: number) {
    if (revealed) return;
    const next = [...answers];
    next[index] = option;
    setAnswers(next);
  }

  function advance() {
    if (index + 1 < questions.length) { setIndex(index + 1); return; }
    setDone(true);
    if (saveAs && score === questions.length) void save(saveAs);
  }

  async function save(id: QuizId) {
    setSaving(true);
    try { setSaved(await submitQuiz(id, answers)); }
    catch { setSaved({ ok: false, message: 'Hasilmu belum tersimpan. Coba lagi sebentar, ya.' }); }
    finally { setSaving(false); }
  }

  function restart() {
    if (onRestart) { onRestart(); return; }
    setIndex(0); setAnswers([]); setDone(false); setSaved(null);
  }

  if (done) {
    const stars = score === questions.length ? 3 : score >= Math.ceil(questions.length / 2) ? 2 : 1;
    return (
      <section className={styles.quizResult} aria-labelledby="hasil">
        <div className={styles.stars} role="img" aria-label={`${stars} dari 3 bintang`}>
          {[0, 1, 2].map((i) => <span key={i} className={i < stars ? styles.starOn : styles.starOff}><Sticker name="star" size={i === 1 ? 64 : 50} /></span>)}
        </div>
        <h2 id="hasil" ref={resultRef} tabIndex={-1}>{perfect ? 'Sempurna!' : stars === 2 ? 'Hampir sempurna!' : 'Ayo coba lagi!'}</h2>
        <p className={styles.quizScore}><b>{score}</b> dari {questions.length} benar</p>
        <p className={styles.quizSave} role="status">
          {!saveAs ? 'Ini latihan bebas, jadi tidak ada XP. Asah terus kemampuanmu!'
            : !perfect ? 'Jawab semua benar untuk mendapat 10 XP. Baca lagi pembahasannya, lalu coba lagi.'
            : saving ? 'Menyimpan hasilmu…'
            : saved?.ok ? (saved.xp > 0 ? `Hebat! Kamu mendapat ${saved.xp} XP.` : 'Kamu sudah pernah menyelesaikan latihan ini, jadi XP tidak bertambah lagi.')
            : saved ? saved.message : ''}
        </p>
        <details className={styles.details}>
          <summary><span style={{ flex: 1 }}>Lihat pembahasan</span></summary>
          <ol className={`${styles.inner} ${styles.review}`}>
            {questions.map((q, i) => (
              <li key={q.question}>
                <strong>{q.question}</strong>
                <span className={answers[i] === q.correct ? styles.reviewOk : styles.reviewNo}>
                  {answers[i] === q.correct ? 'Benar' : `Jawabanmu: ${q.options[answers[i]]}`}
                </span>
                <span>Jawaban benar: <b>{q.options[q.correct]}</b>. {q.explanation}</span>
              </li>
            ))}
          </ol>
        </details>
        <div className={styles.quizActions}>
          <button type="button" className={`${styles.btn} ${styles.btnBlock}`} onClick={restart}><RotateCcw size={20} aria-hidden="true" /> Main lagi</button>
          <Link href={backHref} className={`${styles.btnGhost} ${styles.btnBlock}`}>{backLabel}</Link>
        </div>
      </section>
    );
  }

  const right = revealed && picked === current.correct;
  return (
    <section className={styles.quiz} aria-labelledby="soal">
      <div className={styles.quizTop}>
        <span>Soal {index + 1} dari {questions.length}</span>
        <span className={styles.quizBar} role="progressbar" aria-label="Kemajuan kuis" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={index + (revealed ? 1 : 0)}>
          <span style={{ width: `${((index + (revealed ? 1 : 0)) / questions.length) * 100}%` }} />
        </span>
      </div>
      <h2 id="soal" className={styles.quizQuestion}>{current.question}</h2>
      <div className={styles.options} role="group" aria-labelledby="soal">
        {current.options.map((option, i) => {
          const state = !revealed ? '' : i === current.correct ? styles.optRight : i === picked ? styles.optWrong : styles.optDim;
          return (
            <button key={option} type="button" className={`${styles.option} ${state}`} onClick={() => choose(i)} aria-disabled={revealed} aria-pressed={picked === i}>
              <span className={styles.optLetter} aria-hidden="true">{revealed && i === current.correct ? <Check size={18} /> : revealed && i === picked ? <X size={18} /> : letters[i]}</span>
              <span>{option}</span>
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {revealed && (
          <div className={`${styles.feedback} ${right ? styles.feedbackOk : styles.feedbackNo}`}>
            <strong>{right ? 'Benar, hebat!' : 'Belum tepat.'}</strong>
            <p>{right ? '' : `Jawaban yang benar: ${current.options[current.correct]}. `}{current.explanation}</p>
          </div>
        )}
      </div>
      {revealed && (
        <button ref={nextRef} type="button" className={`${styles.btn} ${styles.btnBlock}`} onClick={advance}>
          {index + 1 < questions.length ? 'Soal berikutnya' : 'Lihat hasil'} <ArrowRight size={20} aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
