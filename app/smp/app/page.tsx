import Link from 'next/link';
import { ArrowRight, BookOpen, HeartHandshake, LifeBuoy, School, Target, UsersRound } from 'lucide-react';
import { loadSmpProgress } from '@/lib/learning/smp-server';
import { smpLessons, smpLevelTitle } from '@/lib/learning/smp-content';
import { LessonIcon, minutesFor } from '@/components/student-app/lesson-meta';
import teen from '@/components/student-app/teen.module.css';
import { authedClient } from '@/lib/protection/rpc';
import { TeenScene } from '@/components/student-app/teen-art';
import { StudentNotice } from '@/components/student-app/student-ui';
import { Activity } from '@/components/student-app/activity';
import styles from '@/components/student-app/app.module.css';

const features = [
  { href: '/smp/app/safe-space', title: 'Safe Space', text: 'Cerita tanpa nama dan saling mendukung.', Icon: HeartHandshake },
  { href: '/smp/app/komunitas', title: 'Study Circle', text: 'Tanya PR dan bantu teman menjawab.', Icon: UsersRound },
  { href: '/smp/app/belajar', title: 'Belajar', text: 'Materi singkat, latihan, dan XP.', Icon: BookOpen },
  { href: '/smp/app/bantuan', title: 'Butuh bantuan?', text: 'Lapor kejadian atau cari orang tepercaya.', Icon: LifeBuoy },
];

export default async function Home() {
  const progress = await loadSmpProgress(await authedClient(false));
  const done = new Set(progress?.completed_quizzes ?? []);
  const next = smpLessons.find((l) => !done.has(l.id)) ?? null;
  return (
    <>
      <section className={styles.studentHero} aria-labelledby="halo">
        <div><h1 id="halo">Halo, Sahabat Savora!</h1><p>Ruang untuk belajar, terhubung, dan bertumbuh bersama.</p></div>
        <div className={styles.studentHeroArt}><TeenScene /></div>
      </section>
      {progress && <Link href="/smp/app/progres" className={styles.studentRow} style={{ marginTop: 14 }}><span className={styles.studentRowIcon}><Target size={22} aria-hidden="true" /></span><span className={styles.studentRowBody}><strong>Level {progress.level} · {smpLevelTitle(progress.level)}</strong><small>{progress.total_xp} XP · lihat progres dan tantangan</small></span></Link>}
      <StudentNotice>Ini prototipe untuk akun fiktif. Jangan masukkan nama asli, data pribadi, atau kejadian nyata.</StudentNotice>
      <section className={styles.studentSection} aria-labelledby="jelajah"><h2 id="jelajah">Jelajahi ruangmu</h2>
        <div className={styles.studentGrid}>
          {features.map(({ href, title, text, Icon }) => <Link key={href} href={href} className={styles.studentTile}><span className={styles.studentTileIcon}><Icon size={22} aria-hidden="true" /></span><span><strong>{title}</strong><br /><small>{text}</small></span></Link>)}
        </div>
        <Link href="/smp/app/sekolah" className={styles.studentRow} style={{ marginTop: 12 }}><span className={styles.studentRowIcon}><School size={22} aria-hidden="true" /></span><span className={styles.studentRowBody}><strong>Sekolahku</strong><small>Tugas guru, program sekolah, dan layanan BK</small></span></Link>
      </section>
      <Activity type="smp" />
      {next && (
        <section className={styles.studentSection} aria-labelledby="lanjut"><h2 id="lanjut">{done.size === 0 ? 'Mulai dari sini' : 'Lanjutkan belajar'}</h2>
          <div className={teen.spot}>
            <LessonIcon id={next.id} large />
            <div><small>{next.subject}</small><strong>{next.title}</strong><span className={teen.meta}>{next.questions.length} soal · ±{minutesFor(next.questions.length)} menit · +10 XP</span></div>
            <Link href={`/smp/app/belajar/${next.id}`} className={teen.go} aria-label={`Mulai ${next.title}`}>Mulai <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </section>
      )}
    </>
  );
}
