import { Info } from 'lucide-react';
import styles from './auth.module.css';

// Blue information box with an "i" icon, used across sign-in and account screens.
export function Note({ children }: { children: React.ReactNode }) {
  return (
    <p className={`${styles.note} ${styles.noteRow}`}>
      <Info size={18} aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}
