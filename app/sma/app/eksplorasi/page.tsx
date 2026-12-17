import { BookHeart, Compass, GraduationCap, Target } from 'lucide-react';
import { Row, StudentTitle } from '@/components/student-app/student-ui';
import { TeenScene } from '@/components/student-app/teen-art';
import { authedClient, call, guard } from '@/lib/protection/rpc';
import styles from '@/components/student-app/app.module.css';

export const dynamic = 'force-dynamic';
type Summary = { goals_active: number; goals_done: number; reflections: number; has_profile: boolean };

export default async function Explore() {
  const summary = guard(await call<Summary[]>(await authedClient(false), 'growth_summary'))?.[0] ?? null;
  const goals = summary ? (summary.goals_active + summary.goals_done === 0 ? 'Belum ada tujuan' : `${summary.goals_active} aktif · ${summary.goals_done} selesai`) : undefined;
  return (
    <>
      <StudentTitle title="Eksplorasi" subtitle="Kenali dirimu, lalu rencanakan langkahmu." />
      <section className={styles.studentHero} aria-label="Eksplorasi masa depan"><div><h2>Bukan perlombaan.</h2><p>Semua di sini pribadi dan tidak dibandingkan dengan siapa pun.</p></div><div className={styles.studentHeroArt}><TeenScene grade="sma" kind="explore" /></div></section>
      <ol className={styles.studentList} style={{ listStyle: 'none', padding: 0 }}>
        <li><Row href="/sma/app/eksplorasi/minat" icon={<Compass size={22} aria-hidden="true" />} title="1. Minat dan kekuatan" text="18 pernyataan singkat, sekitar 3 menit." badge={summary ? (summary.has_profile ? 'Sudah diisi' : 'Mulai di sini') : undefined} /></li>
        <li><Row href="/sma/app/eksplorasi/jelajah" icon={<GraduationCap size={22} aria-hidden="true" />} title="2. Jelajah jurusan dan karier" text="Bidang studi, contoh profesi, dan kemampuan yang berguna." badge={summary?.has_profile ? 'Ada yang cocok untukmu' : undefined} /></li>
        <li><Row href="/sma/app/eksplorasi/rencana" icon={<Target size={22} aria-hidden="true" />} title="3. Rencana masa depan" text="Tujuan kecil dan persiapan kampus atau beasiswa." badge={goals} /></li>
        <li><Row href="/sma/app/eksplorasi/refleksi" icon={<BookHeart size={22} aria-hidden="true" />} title="Jurnal refleksi" text="Catatan pribadi singkat tentang harimu." badge={summary ? `${summary.reflections} catatan` : undefined} /></li>
      </ol>
      <p style={{ margin: '14px 2px 0', color: '#52647a', fontSize: 12, lineHeight: 1.55 }}>Alat ini membantu refleksi diri, bukan tes psikologi atau saran resmi.</p>
    </>
  );
}
