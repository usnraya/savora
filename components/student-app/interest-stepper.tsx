'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Play } from 'lucide-react';
import { saveInterests } from '@/app/sma/app/eksplorasi/actions';
import { scale, statements } from '@/lib/growth/content';
import styles from './teen.module.css';

// One statement per screen. Picking an answer moves on; "Kembali" lets the student change it.
// The answers are posted as plain form fields; the database computes the scores.
export function InterestStepper({ again }: { again: boolean }) {
  const total = statements.length;
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const finished = answers.length === total && step >= total;

  useEffect(() => { if (started) heading.current?.focus(); }, [step, started]);

  function choose(value: number) {
    const copy = [...answers];
    copy[step] = value;
    setAnswers(copy);
    setStep(step + 1);
  }

  if (!started) {
    return (
      <section className={styles.quiz} aria-labelledby="mulai">
        <div className={styles.quizStart}>
          <h2 id="mulai" style={{ margin: 0, fontSize: 18 }}>{again ? 'Ulangi refleksi' : 'Kenali minatmu'}</h2>
          <p>{total} pernyataan, sekitar 3 menit. Pilih yang paling menggambarkan dirimu sekarang. Tidak ada jawaban benar atau salah.</p>
          <button type="button" className={styles.go} onClick={() => setStarted(true)}><Play size={18} aria-hidden="true" /> {again ? 'Mulai lagi' : 'Mulai'}</button>
        </div>
      </section>
    );
  }

  if (finished) {
    return (
      <section className={styles.quiz} aria-labelledby="selesai">
        <form action={saveInterests} className={styles.result}>
          {answers.map((value, index) => <input key={index} type="hidden" name={`a${index}`} value={value} />)}
          <span className={`${styles.icon} ${styles.iconLg} ${styles.t_green}`} aria-hidden="true"><Check size={28} /></span>
          <h2 id="selesai" ref={heading} tabIndex={-1} style={{ margin: 0, fontSize: 18 }}>Semua terjawab</h2>
          <p>Simpan untuk melihat kecenderungan minatmu dan bidang yang bisa kamu jelajahi.</p>
          <div className={styles.resultActions}>
            <button type="button" className={styles.ghost} onClick={() => setStep(total - 1)}><ArrowLeft size={16} aria-hidden="true" /> Ubah jawaban</button>
            <button type="submit" className={styles.go}>Lihat hasilku</button>
          </div>
        </form>
      </section>
    );
  }

  return (
    <section className={styles.quiz} aria-labelledby="pernyataan">
      <div className={styles.qHead}><span>{step + 1} dari {total}</span>{step > 0 && <button type="button" className={styles.linkButton} onClick={() => setStep(step - 1)}><ArrowLeft size={14} aria-hidden="true" /> Kembali</button>}</div>
      <div className={styles.qBar} aria-hidden="true"><span style={{ width: `${(step / total) * 100}%` }} /></div>
      <h2 id="pernyataan" ref={heading} tabIndex={-1} className={styles.question}>{statements[step]}</h2>
      <ul className={styles.options}>
        {scale.map((text, index) => (
          <li key={text}>
            <button type="button" className={styles.option} onClick={() => choose(index + 1)} aria-pressed={answers[step] === index + 1}>
              <span className={styles.dots} aria-hidden="true">{[0, 1, 2, 3].map((d) => <i key={d} data-on={d <= index} />)}</span>{text}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
