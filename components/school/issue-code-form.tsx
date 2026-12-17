'use client';

import { useActionState } from 'react';
import { issueCode, type CodeState } from '@/app/(workspace)/[role]/akun-siswa/actions';
import styles from './school.module.css';

const names: Record<string, string> = { activation: 'aktivasi', reset: 'reset', device: 'perangkat' };

// The plain code is returned once to this admin's screen and never stored or logged.
export function IssueCodeForm({ school, account, purposes }: { school: string; account: string; purposes: string[] }) {
  const [state, run, pending] = useActionState<CodeState, FormData>(issueCode, { kind: 'idle' });
  return (
    <div className={styles.codeCell}>
      {purposes.map((purpose) => (
        <form key={purpose} action={run}>
          <input type="hidden" name="sekolah" value={school} />
          <input type="hidden" name="akun" value={account} />
          <input type="hidden" name="tujuan" value={purpose} />
          <button type="submit" className={styles.miniButton} disabled={pending}>Kode {names[purpose]}</button>
        </form>
      ))}
      {state.kind === 'issued' && (
        <p className={styles.codeShown} role="status">
          Kode {names[state.purpose]}: <code>{state.code}</code>
          <small>Hanya ditampilkan sekali. Berikan secara pribadi, jangan lewat grup kelas. Berlaku sampai {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(state.expires))}.</small>
        </p>
      )}
      {state.kind === 'error' && <p className={styles.formError} role="alert">{state.message}</p>}
    </div>
  );
}
