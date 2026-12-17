'use client';

import { useEffect, useRef, useState } from 'react';
import { namePattern } from '@/lib/learning/rank-names';
import styles from './app.module.css';

// Text field with a live character counter; the server still checks the name.
export function NameInput({ initial }: { initial: string }) {
  const [length, setLength] = useState(initial.length);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const form = ref.current?.form;
    if (!form) return;
    const onReset = () => setLength(initial.length);
    form.addEventListener('reset', onReset);
    return () => form.removeEventListener('reset', onReset);
  }, [initial]);
  return (
    <div className={styles.nameField}>
      <div className={styles.nameFieldHead}>
        <label htmlFor="nama-panggilan">Nama panggilanmu</label>
        <span aria-live="polite" className={length > 16 ? styles.nameOver : undefined}>{length} / 16</span>
      </div>
      <input ref={ref} id="nama-panggilan" name="name" type="text" required minLength={3} maxLength={16} pattern={namePattern}
        autoComplete="off" spellCheck={false} defaultValue={initial} placeholder="Contoh: Bintang Kecil"
        aria-describedby="nama-tips" onChange={(e) => setLength(e.target.value.length)} className={styles.nameText} />
    </div>
  );
}
