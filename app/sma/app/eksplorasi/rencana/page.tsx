import { Check, RotateCcw, Trash2 } from 'lucide-react';
import { StudentEmpty, StudentFlash, StudentTitle } from '@/components/student-app/student-ui';
import styles from '@/components/student-app/teen.module.css';
import { campusChecklist, goalCategories } from '@/lib/growth/content';
import { authedClient, call, guard } from '@/lib/protection/rpc';
import { addGoal, removeGoal, toggleGoal } from '../actions';

export const dynamic = 'force-dynamic';
type Goal = { id: string; title: string; category: string; target_month: string | null; status: string };

const month = (value: string | null) => (value ? new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(value)) : 'Tanpa target bulan');

// The next 24 months (Jakarta time) as "YYYY-MM", which the action already accepts.
function nextMonths() {
  const [year, month] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit' }).format(new Date()).split('-').map(Number);
  return Array.from({ length: 24 }, (_, i) => {
    const d = new Date(Date.UTC(year, month - 1 + i, 1));
    return { value: d.toISOString().slice(0, 7), label: new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d) };
  });
}

export default async function Plan({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const { pesan } = await searchParams;
  const goals = guard(await call<Goal[]>(await authedClient(false), 'my_goals'));
  const active = goals?.filter((g) => g.status !== 'selesai') ?? [];
  const done = goals?.filter((g) => g.status === 'selesai') ?? [];
  const item = (goal: Goal) => (
    <li key={goal.id} className={`${styles.entry} ${goal.status === 'selesai' ? styles.goalDone : ''}`}>
      <strong>{goal.title}</strong>
      <p className={styles.when}>{goalCategories[goal.category as keyof typeof goalCategories] ?? goal.category} · {month(goal.target_month)}</p>
      <div className={styles.entryActions}>
        <form action={toggleGoal}><input type="hidden" name="id" value={goal.id} /><input type="hidden" name="done" value={goal.status === 'selesai' ? 'tidak' : 'ya'} />
          <button type="submit" className={styles.small}>{goal.status === 'selesai' ? <><RotateCcw size={15} aria-hidden="true" /> Aktifkan lagi</> : <><Check size={15} aria-hidden="true" /> Tandai selesai</>}</button>
        </form>
        <form action={removeGoal}><input type="hidden" name="id" value={goal.id} /><button type="submit" className={styles.small} aria-label={`Hapus tujuan ${goal.title}`}><Trash2 size={15} aria-hidden="true" /> Hapus</button></form>
      </div>
    </li>
  );
  return (
    <>
      <StudentTitle title="Rencana masa depan" back="/sma/app/eksplorasi" subtitle="Tujuan kecil yang bisa kamu capai satu per satu." />
      <StudentFlash code={pesan} />
      <section className={styles.card} aria-labelledby="tambah"><h2 id="tambah">Tambah tujuan</h2>
        <form action={addGoal} className={styles.form}>
          <label htmlFor="title">Tujuanmu</label><input id="title" name="title" type="text" required maxLength={120} placeholder="Contoh: Membaca 1 buku per bulan" />
          <label htmlFor="category">Kategori</label><select id="category" name="category" required defaultValue=""><option value="" disabled>Pilih kategori</option>{Object.entries(goalCategories).map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select>
          <label htmlFor="bulan">Target bulan (opsional)</label>
          <select id="bulan" name="bulan" defaultValue=""><option value="">Tanpa target bulan</option>{nextMonths().map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</select>
          <button type="submit" className={styles.go}>Simpan tujuan</button>
        </form>
      </section>
      <section className={styles.section} aria-labelledby="daftar">
        <div className={styles.sectionHead}><h2 id="daftar">Tujuanmu</h2>{goals && goals.length > 0 && <small>{active.length} aktif · {done.length} selesai</small>}</div>
        {goals === null ? <StudentEmpty>Tujuan belum bisa dibuka sekarang. Coba lagi sebentar, ya.</StudentEmpty> : goals.length === 0 ? <StudentEmpty>Belum ada tujuan. Mulai dari satu langkah kecil.</StudentEmpty> : (
          <ul className={styles.list}>{active.map(item)}{done.map(item)}</ul>
        )}
      </section>
      <section className={styles.card} aria-labelledby="kampus"><h2 id="kampus">Persiapan kampus dan beasiswa</h2>
        <p className={styles.sub}>Daftar umum. Cek nama kampus, beasiswa, tanggal, dan persyaratan di sumber resmi.</p>
        <ol className={styles.checklist}>{campusChecklist.map((text) => <li key={text}>{text}</li>)}</ol>
      </section>
    </>
  );
}
