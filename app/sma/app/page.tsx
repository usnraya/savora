import Link from 'next/link';
import { ArrowRight, BookOpen, ChevronRight, Clock3, Compass, HeartHandshake, LifeBuoy, School, UsersRound } from 'lucide-react';
import { TeenScene } from '@/components/student-app/teen-art';
import { StudentNotice } from '@/components/student-app/student-ui';
import { LessonIcon, minutesFor } from '@/components/student-app/lesson-meta';
import teen from '@/components/student-app/teen.module.css';
import { smaLessons } from '@/lib/learning/sma-content';
import { loadSmaDone } from '@/lib/learning/sma-server';
import { authedClient, call, guard } from '@/lib/protection/rpc';
import { Activity } from '@/components/student-app/activity';
import styles from '@/components/student-app/app.module.css';

const features = [
  { href: '/sma/app/belajar', title: 'Belajar', text: 'Ringkasan materi dan cek pemahaman.', Icon: BookOpen },
  { href: '/sma/app/komunitas', title: 'Study Circle', text: 'Tanya soal dan bantu teman menjawab.', Icon: UsersRound },
  { href: '/sma/app/safe-space', title: 'Safe Space', text: 'Cerita tanpa nama dan saling mendukung.', Icon: HeartHandshake },
  { href: '/sma/app/bantuan', title: 'Butuh bantuan?', text: 'Lapor kejadian atau cari orang tepercaya.', Icon: LifeBuoy },
];

type Summary = { goals_active: number; goals_done: number; reflections: number; has_profile: boolean };

export const dynamic = 'force-dynamic';

export default async function Home() {
  const client = await authedClient(false);
  const [summaryResult, done] = await Promise.all([call<Summary[]>(client, 'growth_summary'), loadSmaDone(client)]);
  const summary = guard(summaryResult)?.[0] ?? null;
  const next = smaLessons.find((l) => !done.has(l.id)) ?? null;
  return (
    <>
      <section className={styles.studentHero} aria-labelledby="halo">
        <div><h1 id="halo">Langkah kecil hari ini, untuk masa depanmu.</h1><p>Ruang belajar, berbagi, dan bertumbuh sesuai ritmemu.</p></div>
        <div className={styles.studentHeroArt}><TeenScene grade="sma" kind="explore" /></div>
      </section>
      {summary && (
        <section className={styles.levelCard} aria-label="Eksplorasi masa depan">
          <span className={`${styles.studentRowIcon} ${styles.growthIcon}`} aria-hidden="true"><Compass size={26} /></span>
          <div className={styles.levelBody}>
            <strong>{summary.has_profile ? `${summary.goals_active} tujuan aktif · ${summary.reflections} catatan` : 'Kenali minatmu dalam 3 menit'}</strong>
            <small>{summary.has_profile ? 'Eksplorasi masa depanmu. Hanya kamu yang melihat ini.' : 'Refleksi singkat, lalu jelajahi jurusan yang cocok.'}</small>
          </div>
          <Link href="/sma/app/eksplorasi" className={styles.levelLink}>{summary.has_profile ? 'Buka' : 'Mulai'} <ChevronRight size={16} aria-hidden="true" /></Link>
        </section>
      )}
      <StudentNotice>Ini prototipe dengan akun contoh. Jangan tulis nama asli, data pribadi, atau kejadian nyata di sini, ya.</StudentNotice>
      <section className={styles.studentSection} aria-labelledby="jelajah"><h2 id="jelajah">Ruang untukmu</h2>
        <div className={`${styles.studentGrid} ${styles.featureGrid}`}>{features.map(({ href, title, text, Icon }) => <Link key={href} href={href} className={styles.studentTile}><span className={styles.studentTileIcon}><Icon size={22} aria-hidden="true" /></span><span><strong>{title}</strong><br /><small>{text}</small></span></Link>)}</div>
        <Link href="/sma/app/sekolah" className={`${styles.studentRow} ${styles.schoolRow}`}><span className={styles.studentRowIcon}><School size={22} aria-hidden="true" /></span><span className={styles.studentRowBody}><strong>Sekolahku</strong><small>Tugas guru, program sekolah, dan layanan BK</small></span><ChevronRight size={20} aria-hidden="true" className={styles.studentRowArrow} /></Link>
      </section>
      <Activity type="sma" />
      {next && (
        <section className={styles.studentSection} aria-labelledby="lanjut"><h2 id="lanjut">{done.size === 0 ? 'Mulai dari sini' : 'Lanjutkan belajar'}</h2>
          <div className={teen.spot}>
            <LessonIcon id={next.id} large solid />
            <div><small className={teen.spotSubject}>{next.subject}</small><strong>{next.title}</strong><span className={teen.meta}>{next.questions.length} soal · <Clock3 size={13} aria-hidden="true" className={teen.inlineIcon} /> ±{minutesFor(next.questions.length)} menit</span></div>
            <Link href={`/sma/app/belajar/${next.id}`} className={teen.go} aria-label={`Mulai ${next.title}`}>Mulai <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </section>
      )}
    </>
  );
}
