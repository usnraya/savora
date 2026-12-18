'use client';

import { useActionState, useState } from 'react';
import { HeartHandshake, KeyRound, UsersRound } from 'lucide-react';
import { inviteStaff, type StaffCodeState } from '@/app/(workspace)/[role]/akun-siswa/staf/actions';
import type { SchoolClass } from '@/lib/school/admin';
import styles from './school.module.css';

const roles = [
  { value: 'homeroom', title: 'Wali kelas', text: 'Melihat siswa di satu kelas, menerbitkan kode aktivasi, reset, dan perangkat untuk kelas itu.', Icon: UsersRound },
  { value: 'recovery_officer', title: 'Petugas pemulihan', text: 'Menerbitkan kode reset dan perangkat untuk semua siswa sekolah.', Icon: KeyRound },
  { value: 'counselor', title: 'Guru BK', text: 'Menerima dan menanggapi permintaan konseling dari siswa.', Icon: HeartHandshake },
] as const;

export function StaffInviteForm({ school, classes }: { school: string; classes: SchoolClass[] }) {
  const [state, run, pending] = useActionState<StaffCodeState, FormData>(inviteStaff, { kind: 'idle' });
  const [role, setRole] = useState<(typeof roles)[number]['value']>('homeroom');
  const needsClass = role === 'homeroom';
  return (
    <form action={run} className={styles.invite}>
      <input type="hidden" name="sekolah" value={school} />
      <fieldset className={styles.inviteRoles}>
        <legend>Peran</legend>
        {roles.map(({ value, title, text, Icon }) => (
          <label key={value} className={styles.roleCard}>
            <input type="radio" name="peran" value={value} checked={role === value} onChange={() => setRole(value)} />
            <span className={styles.roleIcon} aria-hidden="true"><Icon size={18} /></span>
            <span><strong>{title}</strong><small>{text}</small></span>
          </label>
        ))}
      </fieldset>
      <div className={styles.inviteRow}>
        {needsClass && (
          <label className={styles.inviteField}>
            <span>Kelas</span>
            <select name="kelas" className={styles.select} required>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.level.toUpperCase()} · {c.academic_year}</option>)}
            </select>
          </label>
        )}
        <button type="submit" className={styles.button} disabled={pending || (needsClass && classes.length === 0)}>{pending ? 'Membuat…' : 'Buat kode staf'}</button>
      </div>
      {needsClass && classes.length === 0 && <p className={styles.inviteHint}>Belum ada kelas. Buat kelas dulu di menu Kelas.</p>}
      {state.kind === 'issued' && (
        <p className={styles.codeShown} role="status">
          Kode staf: <code>{state.code}</code>
          <small>Hanya ditampilkan sekali dan berlaku 7 hari. Berikan langsung ke guru yang bersangkutan; mereka membukanya di halaman Gabung sebagai staf.</small>
        </p>
      )}
      {state.kind === 'error' && <p className={styles.formError} role="alert">{state.message}</p>}
    </form>
  );
}
