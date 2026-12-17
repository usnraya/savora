'use client';

import { useFormStatus } from 'react-dom';
import styles from './auth.module.css';

// Disabled while the request runs so a double tap cannot send the form twice.
export function SubmitButton({ children, pending = 'Memproses…', variant = 'primary', className }: {
  children: React.ReactNode; pending?: string; variant?: 'primary' | 'secondary';
  /** Replaces the variant styling when given. */
  className?: string;
}) {
  const status = useFormStatus();
  return (
    <button type="submit" className={className ?? (variant === 'primary' ? styles.primary : styles.secondary)}
      disabled={status.pending} aria-disabled={status.pending}>
      {status.pending ? pending : children}
    </button>
  );
}
