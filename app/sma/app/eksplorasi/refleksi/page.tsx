import Link from 'next/link';
import { Annoyed, Frown, Laugh, Meh, Smile, Trash2 } from 'lucide-react';
import { StudentEmpty, StudentFlash, StudentTitle } from '@/components/student-app/student-ui';
import styles from '@/components/student-app/teen.module.css';
import { moods } from '@/lib/growth/content';
import { formatDate } from '@/lib/protection/labels';
import { authedClient, call, guard } from '@/lib/protection/rpc';
import { removeReflection, writeReflection } from '../actions';

export const dynamic = 'force-dynamic';
type Note = { id: string; note: string; mood: number | null; created_at: string };
const faces = [Frown, Annoyed, Meh, Smile, Laugh];

export default async function Journal({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const { pesan } = await searchParams;
  const notes = guard(await call<Note[]>(await authedClient(false), 'my_reflections'));
  return (
    <>
      <StudentTitle title="Jurnal refleksi" back="/sma/app/eksplorasi" subtitle="Catatan pribadi. Hanya kamu yang bisa membacanya." />
      <StudentFlash code={pesan} />
      <section className={styles.card} aria-labelledby="tulis"><h2 id="tulis">Hari ini</h2>
        <form action={writeReflection} className={styles.form}>
          <fieldset className={styles.moods}>
            <legend>Bagaimana perasaanmu? (opsional)</legend>
            {moods.map((text, index) => { const Face = faces[index]; return <label key={text}><input type="radio" name="mood" value={index + 1} /><Face size={24} aria-hidden="true" />{text}</label>; })}
          </fieldset>
          <label htmlFor="note">Apa yang kamu pelajari atau rasakan?</label><textarea id="note" name="note" required maxLength={1000} placeholder="Satu atau dua kalimat sudah cukup." />
          <button type="submit" className={styles.go}>Simpan catatan</button>
        </form>
      </section>
      <div className={styles.safety} role="note"><span>Jurnal ini tidak dibaca siapa pun, termasuk moderator. Kalau kamu merasa tidak aman atau sangat tertekan, bicaralah dengan orang dewasa tepercaya atau buka <Link href="/sma/app/bantuan">Butuh bantuan</Link>.</span></div>
      <section className={styles.section} aria-labelledby="catatan">
        <div className={styles.sectionHead}><h2 id="catatan">Catatanmu</h2>{notes && notes.length > 0 && <small>{notes.length} catatan</small>}</div>
        {notes === null ? <StudentEmpty>Catatan belum bisa dibuka sekarang. Coba lagi sebentar, ya.</StudentEmpty> : notes.length === 0 ? <StudentEmpty>Belum ada catatan. Tulis yang pertama di atas.</StudentEmpty> : (
          <ul className={styles.list}>{notes.map((item) => (
            <li key={item.id} className={styles.entry}>
              <p className={styles.when}>{formatDate(item.created_at)}{item.mood ? ` · ${moods[item.mood - 1]}` : ''}</p>
              <p>{item.note}</p>
              <div className={styles.entryActions}><form action={removeReflection}><input type="hidden" name="id" value={item.id} /><button type="submit" className={styles.small} aria-label="Hapus catatan ini"><Trash2 size={15} aria-hidden="true" /> Hapus</button></form></div>
            </li>))}</ul>
        )}
      </section>
    </>
  );
}
