'use client';

import { useState } from 'react';
import { Eye, EyeOff, LockKeyhole } from 'lucide-react';
import styles from './auth.module.css';

export function PasswordField({ id, name, label, autoComplete = 'current-password', hint, iconOnly, lockIcon, placeholder, hideLabel }: {
  id: string; name: string; label: string; autoComplete?: string; hint?: string;
  /** Keep the label for screen readers only (the placeholder says the same). */
  hideLabel?: boolean;
  /** Lock icon inside the field, on the left. */
  lockIcon?: boolean; placeholder?: string;
  /** Show only the eye icon; the text stays for screen readers. */
  iconOnly?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={hideLabel ? styles.srOnly : undefined}>{label}</label>
      <div className={`${styles.secretWrap} ${iconOnly ? styles.eyeOnly : ''} ${lockIcon ? styles.withIcon : ''}`}>
        {lockIcon && <LockKeyhole size={18} aria-hidden="true" className={styles.fieldIcon} />}
        <input placeholder={placeholder} className={styles.input} id={id} name={name} type={visible ? 'text' : 'password'}
          autoComplete={autoComplete} required maxLength={1024} aria-describedby={hint ? `${id}-hint` : undefined} />
        <button type="button" className={styles.reveal} onClick={() => setVisible((v) => !v)}
          aria-pressed={visible} aria-controls={id}>
          {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          <span>{visible ? 'Sembunyikan' : 'Tampilkan'}</span>
        </button>
      </div>
      {hint && <p id={`${id}-hint`} className={styles.hint}>{hint}</p>}
    </div>
  );
}
