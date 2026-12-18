'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import { addStudent, type AddState } from '@/app/(workspace)/[role]/akun-siswa/actions';
import type { SchoolClass } from '@/lib/school/admin';
import styles from './school.module.css';

const levelNames = { sd: 'SD', smp: 'SMP', sma: 'SMA' } as const;

// One student at a time, checked by the same database function as the import. No NIK, address,
// birth date, PIN, or password is ever asked.
export function AddStudentForm({ school, classes }: { school: string; classes: SchoolClass[] }) {
  const [open, setOpen] = useState(false);
  const [state, run, pending] = useActionState<AddState, FormData>(addStudent, { kind: 'idle' });
  const form = useRef<HTMLFormElement>(null);
  const levels = classes.length ? [...new Set(classes.map((c) => c.level))] : (['sd', 'smp', 'sma'] as const);
  const [level, setLevel] = useState<string>(levels[0]);
  const year = classes.map((c) => c.academic_year).sort().at(-1) ?? '2026/2027';
  const classNames = [...new Set(classes.filter((c) => c.level === level).map((c) => c.name))];

  useEffect(() => { if (state.kind === 'done') form.current?.reset(); }, [state]);

  if (!open) {
    return (
      <button type="button" className={styles.addButton} onClick={() => setOpen(true)}>
        <UserPlus size={17} aria-hidden="true" /> Tambah siswa
      </button>
    );
  }
  return (
    <div className={styles.addBox}>
      <div className={styles.addHead}>
        <h3>Tambah satu siswa</h3>
        <button type="button" className={styles.iconButton} onClick={() => setOpen(false)} aria-label="Tutup formulir tambah siswa"><X size={18} /></button>
      </div>
      <form ref={form} action={run} className={styles.addGrid}>
        <input type="hidden" name="sekolah" value={school} />
        <label>Kode siswa<input name="kode" className={styles.input} required maxLength={20} pattern="[A-Za-z0-9\-]{1,20}" placeholder="0043" /></label>
        <label>Nama panggilan<input name="nama" className={styles.input} required maxLength={40} placeholder="Dewi" /></label>
        <label>Jenjang
          <select name="jenjang" className={styles.select} value={level} onChange={(e) => setLevel(e.target.value)}>
            {levels.map((l) => <option key={l} value={l}>{levelNames[l]}</option>)}
          </select>
        </label>
        <label>Kelas<input name="kelas" className={styles.input} required maxLength={10} list="kelas-tersedia" placeholder={classNames[0] ?? '10A'} /></label>
        <datalist id="kelas-tersedia">{classNames.map((c) => <option key={c} value={c} />)}</datalist>
        <label>Tahun ajaran<input name="tahun" className={styles.input} required defaultValue={year} pattern="[0-9]{4}/[0-9]{4}" /></label>
        <label>Email sekolah <small>(opsional)</small><input name="email" type="email" className={styles.input} maxLength={120} placeholder="nama@sekolah.sch.id" /></label>
        <label className={styles.addConsent}><input type="checkbox" name="persetujuan" value="ya" /> <span>Persetujuan data siswa sudah selesai dicatat sekolah.</span></label>
        <div className={styles.addActions}>
          <button type="submit" className={styles.button} disabled={pending}>{pending ? 'Menyimpan…' : 'Simpan siswa'}</button>
          <small>Setelah disimpan, terbitkan <strong>Kode aktivasi</strong> dari daftar di bawah.</small>
        </div>
      </form>
      {state.kind === 'done' && <p className={styles.addOk} role="status">{state.name} {state.status === 'baru' ? 'ditambahkan' : 'diperbarui'}. Sekarang terbitkan kode aktivasinya.</p>}
      {state.kind === 'error' && <p className={styles.formError} role="alert">{state.message}</p>}
    </div>
  );
}
