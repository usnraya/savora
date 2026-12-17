import Link from 'next/link';
import { ArrowLeft, CircleAlert, CircleCheck, ChevronRight, Info, TriangleAlert } from 'lucide-react';
import { flashFor } from '@/lib/protection/messages';
import styles from './app.module.css';

export function StudentTitle({ title, back, subtitle }: { title: string; back?: string; subtitle?: string }) {
  return (
    <div className={styles.studentTitle}>
      {back && <Link href={back} className={styles.studentBack} aria-label="Kembali"><ArrowLeft size={20} aria-hidden="true" /></Link>}
      <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
    </div>
  );
}

export function StudentNotice({ children, safety = false }: { children: React.ReactNode; safety?: boolean }) {
  // An icon makes notices stand out: info for reminders, a warning triangle for safety notes.
  const Icon = safety ? TriangleAlert : Info;
  return <p className={`${styles.studentNotice} ${safety ? styles.studentSafety : ''}`}><Icon size={18} aria-hidden="true" className={styles.noticeIcon} /><span>{children}</span></p>;
}

export function StudentFlash({ code }: { code?: string }) {
  const flash = flashFor(code);
  if (!flash) return null;
  const Icon = flash.tone === 'error' ? CircleAlert : CircleCheck;
  return <p role={flash.tone === 'error' ? 'alert' : 'status'} className={`${styles.studentFlash} ${flash.tone === 'error' ? styles.flashError : styles.flashOk}`}><Icon size={18} aria-hidden="true" className={styles.noticeIcon} /><span>{flash.text}</span></p>;
}

export function StudentEmpty({ children }: { children: React.ReactNode }) {
  return <p className={styles.studentEmpty}>{children}</p>;
}

export function Row({ href, icon, title, text, badge }: { href: string; icon: React.ReactNode; title: string; text: string; badge?: string }) {
  return (
    <Link href={href} className={styles.studentRow}>
      <span className={styles.studentRowIcon}>{icon}</span>
      <span className={styles.studentRowBody}><strong>{title}</strong><small>{text}</small>{badge && <span className={styles.studentBadge}>{badge}</span>}</span>
      <ChevronRight size={20} aria-hidden="true" className={styles.studentRowArrow} />
    </Link>
  );
}
