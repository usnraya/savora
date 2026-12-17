'use client';

import { useActionState, useState } from 'react';
import { inviteStaff, type StaffCodeState } from '@/app/(workspace)/[role]/akun-siswa/staf/actions';
import type { SchoolClass } from '@/lib/school/admin';
import styles from './school.module.css';

export function StaffInviteForm({ school, classes }: { school: string; classes: SchoolClass[] }) {
  const [state, run, pending] = useActionState<StaffCodeState, FormData>(inviteStaff, { kind: 'idle' });
  const [role, setRole] = useState('homeroom');
  return (
    <form action={run} className={styles.formGrid}>
      <input type="hidden" name="sekolah" value={school} />
      <label>Peran
        <select name="peran" className={styles.select} value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="homeroom">Wali kelas (satu kelas)</option>
          <option value="recovery_officer">Petugas pemulihan (kode reset dan perangkat)</option>
          <option value="counselor">Guru BK (permintaan konseling siswa)</option>
        </select>
      </label>
      {role === 'homeroom' && (
        <label>Kelas
          <select name="kelas" className={styles.select} required>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.level.toUpperCase()} · {c.academic_year}</option>)}
          </select>
        </label>
      )}
      <button type="submit" className={styles.button} disabled={pending || (role === 'homeroom' && classes.length === 0)}>Buat kode staf</button>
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
