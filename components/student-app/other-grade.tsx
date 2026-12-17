import Link from 'next/link';
import { AppHeader } from './ui';
import styles from './app.module.css';

// Lessons of another grade show a friendly note instead of the material; the database also refuses them.
export function OtherGrade() {
  return (
    <>
      <AppHeader title="Belajar" back="/sd/app/belajar" />
      <p className={styles.notice} role="status">Materi ini untuk kelas lain. Yuk, pilih materi untuk kelasmu.</p>
      <p><Link href="/sd/app/belajar" className={`${styles.btn} ${styles.btnBlock}`}>Lihat materi kelasku</Link></p>
    </>
  );
}
