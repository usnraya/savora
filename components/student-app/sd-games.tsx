'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Play, RotateCcw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { safetyCards, sdLessons, type SdQuestion } from '@/lib/learning/sd-lessons';
import type { QuizId } from '@/lib/learning/content';
import { Sticker } from './kids';
import { SdIcon } from './sd-icon';
import { SdQuiz } from './sd-quiz';
import styles from './app.module.css';

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Practice only: five random questions from the lessons of the student's grade. Nothing is saved.
// Lessons whose questions need a reading text (quizIntro) are left out.
export function QuickQuiz({ lessons }: { lessons: QuizId[] }) {
  const [round, setRound] = useState<SdQuestion[] | null>(null);
  const [count, setCount] = useState(0);
  const pool = lessons.map((id) => sdLessons[id]).filter((l) => l && !l.quizIntro);
  const subjects = [...new Set(pool.map((l) => l.subject))];
  const start = () => { setRound(shuffle(pool.flatMap((l) => l.questions)).slice(0, 5)); setCount((c) => c + 1); };
  if (pool.length === 0) return <p className={styles.notice} role="status">Soal untuk kelasmu sedang disiapkan. Mampir lagi nanti, ya.</p>;

  if (!round) {
    return (
      <section className={styles.gameStart} aria-labelledby="mulai">
        <SdIcon name="akademik" size={96} />
        <h2 id="mulai">5 soal acak dari pelajaranmu</h2>
        <p>{subjects.join(', ')}. Tanpa batas waktu.</p>
        <button type="button" className={`${styles.btn} ${styles.btnBlock}`} onClick={start}><Play size={20} aria-hidden="true" /> Mulai</button>
      </section>
    );
  }
  return <SdQuiz key={count} questions={round} backHref="/sd/app/bermain" backLabel="Kembali ke Bermain" onRestart={start} />;
}

// Practice only: decide whether a fictional situation is safe.
export function SafetyGame() {
  const [deck, setDeck] = useState<typeof safetyCards | null>(null);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const nextRef = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const finished = deck !== null && index >= deck.length;

  useEffect(() => { if (answer !== null) nextRef.current?.focus(); }, [answer]);
  useEffect(() => { if (finished) resultRef.current?.focus(); }, [finished]);

  const start = () => { setDeck(shuffle(safetyCards)); setIndex(0); setAnswer(null); setScore(0); };

  if (!deck) {
    return (
      <section className={styles.gameStart} aria-labelledby="mulai">
        <Sticker name="shield" size={84} />
        <h2 id="mulai">Aman atau tidak aman?</h2>
        <p>Baca setiap kejadian, lalu pilih. Ada {safetyCards.length} kartu. Semua kejadian fiktif.</p>
        <button type="button" className={`${styles.btn} ${styles.btnBlock}`} onClick={start}><Play size={20} aria-hidden="true" /> Mulai</button>
      </section>
    );
  }

  if (finished) {
    const stars = score === deck.length ? 3 : score >= deck.length / 2 ? 2 : 1;
    return (
      <section className={styles.quizResult} aria-labelledby="hasil">
        <div className={styles.stars} role="img" aria-label={`${stars} dari 3 bintang`}>
          {[0, 1, 2].map((i) => <span key={i} className={i < stars ? styles.starOn : styles.starOff}><Sticker name="star" size={i === 1 ? 64 : 50} /></span>)}
        </div>
        <h2 id="hasil" ref={resultRef} tabIndex={-1}>{stars === 3 ? 'Kamu penjaga yang hebat!' : 'Terus berlatih, ya!'}</h2>
        <p className={styles.quizScore}><b>{score}</b> dari {deck.length} tepat</p>
        <p className={styles.quizSave}>Kalau ragu sebuah kejadian aman atau tidak, tanyakan ke orang dewasa yang kamu percaya.</p>
        <div className={styles.quizActions}>
          <button type="button" className={`${styles.btn} ${styles.btnBlock}`} onClick={start}><RotateCcw size={20} aria-hidden="true" /> Main lagi</button>
          <Link href="/sd/app/bermain" className={`${styles.btnGhost} ${styles.btnBlock}`}>Kembali ke Bermain</Link>
        </div>
      </section>
    );
  }

  const card = deck[index];
  const right = answer !== null && answer === card.safe;
  function pick(safe: boolean) {
    if (answer !== null) return;
    setAnswer(safe);
    if (safe === card.safe) setScore((s) => s + 1);
  }
  return (
    <section className={styles.quiz} aria-labelledby="kartu">
      <div className={styles.quizTop}>
        <span>Kartu {index + 1} dari {deck.length}</span>
        <span className={styles.quizBar} role="progressbar" aria-label="Kemajuan permainan" aria-valuemin={0} aria-valuemax={deck.length} aria-valuenow={index + (answer !== null ? 1 : 0)}>
          <span style={{ width: `${((index + (answer !== null ? 1 : 0)) / deck.length) * 100}%` }} />
        </span>
      </div>
      <h2 id="kartu" className={styles.sceneCard}>{card.text}</h2>
      <div className={styles.safeChoices} role="group" aria-labelledby="kartu">
        <button type="button" className={`${styles.safeBtn} ${styles.safeYes} ${answer === true ? styles.safePicked : ''}`} onClick={() => pick(true)} aria-pressed={answer === true} aria-disabled={answer !== null}>
          <ShieldCheck size={30} aria-hidden="true" /> Aman
        </button>
        <button type="button" className={`${styles.safeBtn} ${styles.safeNo} ${answer === false ? styles.safePicked : ''}`} onClick={() => pick(false)} aria-pressed={answer === false} aria-disabled={answer !== null}>
          <ShieldAlert size={30} aria-hidden="true" /> Tidak aman
        </button>
      </div>
      <div aria-live="polite">
        {answer !== null && (
          <div className={`${styles.feedback} ${right ? styles.feedbackOk : styles.feedbackNo}`}>
            <strong>{right ? 'Tepat!' : 'Belum tepat.'} Ini {card.safe ? 'aman' : 'tidak aman'}.</strong>
            <p>{card.why}</p>
          </div>
        )}
      </div>
      {answer !== null && (
        <button ref={nextRef} type="button" className={`${styles.btn} ${styles.btnBlock}`} onClick={() => { setIndex(index + 1); setAnswer(null); }}>
          {index + 1 < deck.length ? 'Kartu berikutnya' : 'Lihat hasil'} <ArrowRight size={20} aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
