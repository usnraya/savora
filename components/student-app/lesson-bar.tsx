import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import styles from './teen.module.css';

// Top bar for a lesson and its practice: back button, "SAVORA Connect · Belajar", title, chips, and a
// thin progress line. No hooks, so both server and client components can use it.
export function LessonBar({ app, back, backLabel, title, chips, progress }: {
  app: 'Connect' | 'Rise'; back: string; backLabel: string; title: string; chips: React.ReactNode; progress?: number;
}) {
  return (
    <div className={styles.lessonBar}>
      <Link href={back} className={styles.lessonBack} aria-label={backLabel}><ChevronLeft size={20} aria-hidden="true" /></Link>
      <div className={styles.lessonBarTitle}>
        <small>SAVORA {app} · Belajar</small>
        <h1>{title}</h1>
      </div>
      <div className={styles.lessonBarChips}>{chips}</div>
      {progress !== undefined && <span className={styles.lessonBarLine} aria-hidden="true"><span style={{ width: `${Math.max(0, Math.min(100, progress))}%` }} /></span>}
    </div>
  );
}
