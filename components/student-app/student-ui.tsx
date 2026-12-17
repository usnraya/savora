import Link from 'next/link';
import { ArrowLeft, ChevronRight } from 'lucide-react';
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
  return <p className={`${styles.studentNotice} ${safety ? styles.studentSafety : ''}`}>{children}</p>;
}

export function StudentFlash({ code }: { code?: string }) {
  const flash = flashFor(code);
  if (!flash) return null;
  return <p role={flash.tone === 'error' ? 'alert' : 'status'} className={`${styles.studentFlash} ${flash.tone === 'error' ? styles.flashError : styles.flashOk}`}>{flash.text}</p>;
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
