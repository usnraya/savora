'use client';

import { useState } from 'react';
import { textProblem, textProblemMessage } from '@/lib/protection/word-filter';
import styles from './teen.module.css';

// Community form: checks the text before sending so the student keeps what they wrote and can fix it.
// The server action checks again; moderators still read everything before it is published.
export function KindForm({ action, className, children }: { action: (formData: FormData) => Promise<void>; className?: string; children: React.ReactNode }) {
  const [message, setMessage] = useState('');
  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    const box = event.currentTarget.elements.namedItem('body');
    if (!(box instanceof HTMLTextAreaElement)) return;
    const problem = textProblem(box.value);
    if (!problem) { setMessage(''); return; }
    event.preventDefault();
    setMessage(textProblemMessage[problem]);
    box.focus();
    box.scrollIntoView({ block: 'center' });
  }
  return (
    <form action={action} onSubmit={onSubmit} className={className}>
      {children}
      {message && <p role="alert" className={styles.formAlert}>{message}</p>}
    </form>
  );
}
