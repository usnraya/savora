import Link from 'next/link';
import { UnreadTag } from '@/components/student-app/unread';
import { ArrowRight, ChevronRight, FileText, GraduationCap, HeartHandshake, House, MapPin, MessageCircle, Siren } from 'lucide-react';
import { HelpScene } from '@/components/student-app/kids';
import { LessonIcon } from '@/components/student-app/lesson-icon';
import { SdIcon } from '@/components/student-app/sd-icon';
import { AppHeader } from '@/components/student-app/ui';

import styles from '@/components/student-app/app.module.css';
import { quizzes } from '@/lib/learning/content';
import { sdLessons, specialOrder } from '@/lib/learning/sd-lessons';
import { loadPlan } from '@/lib/learning/server';

const steps = [
  { Icon: MapPin, title: 'Pergi ke tempat aman', text: 'Menjauh dari orang atau hal yang membuatmu takut.' },
  { Icon: MessageCircle, title: 'Cerita ke orang dewasa', text: 'Pilih orang dewasa yang kamu percaya.' },
  { Icon: FileText, title: 'Lapor di sini', text: 'Kalau belum ada yang membantu, atau sulit bercerita langsung.' },
];

const trusted = [
  { Icon: House, who: 'Orang tua atau wali', tone: 'rk_sky' },
  { Icon: GraduationCap, who: 'Wali kelas atau guru BK', tone: 'rk_mint' },
  { Icon: HeartHandshake, who: 'Orang dewasa lain yang kamu percaya', tone: 'rk_rose' },
];

export default async function Help() {
  // Safety lessons of the student's own grade, so every link opens real material.
  const plan = await loadPlan();
  const lessons = specialOrder.filter((id) => plan.quizzes.includes(id)).map((id) => sdLessons[id]);

  return (
    <>
      <AppHeader title="Bantuan" back="/sd/app" />
      <section className={styles.banner} aria-labelledby="sendiri" style={{ background: 'linear-gradient(135deg, #cfe4ff, #e6f1ff)', boxShadow: '0 6px 0 #8bbcf0' }}>
        <div>
          <p className={styles.heroKicker}>BANTUAN</p>
          <h1 id="sendiri" className={styles.bannerLead}>Kamu tidak sendirian.</h1>
          <p style={{ color: '#1d466f' }}>Cerita, tanya, atau minta bantuan di sini.</p>
        </div>
        <div className={styles.bannerArt}><HelpScene /></div>
      </section>

      <p className={styles.repDanger} role="note"><Siren size={22} aria-hidden="true" /><span><strong>Dalam bahaya sekarang?</strong> Pergi ke tempat aman dan segera cari orang dewasa terdekat atau layanan darurat setempat. Aplikasi ini bukan layanan darurat.</span></p>

      <section className={styles.helpMain} aria-labelledby="lapor">
        <SdIcon name="bantuan" size={88} className={styles.helpMainIcon} />
        <div>
          <h2 id="lapor">Lapor Bantuan</h2>
          <p>Ceritakan hal yang membuatmu tidak aman. Hanya 4 langkah, tidak perlu bukti.</p>
          <div className={styles.helpActions}>
            <Link href="/sd/app/lapor" className={styles.homeGo}>Mulai melapor <ArrowRight size={18} aria-hidden="true" /></Link>
            <Link href="/sd/app/lapor#laporanku" className={styles.homeGhost} style={{ marginTop: 0 }}>Lihat laporanku<UnreadTag area="lapor" /></Link>
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="cara">
        <h2 id="cara">Cara minta bantuan</h2>
        <ol className={styles.helpSteps}>
          {steps.map(({ Icon, title, text }, i) => (
            <li key={title}>
              <span className={styles.helpStepNo} aria-hidden="true">{i + 1}</span>
              <Icon size={28} aria-hidden="true" className={styles.helpStepIcon} />
              <strong>{title}</strong>
              <span>{text}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.section} aria-labelledby="tepercaya">
        <h2 id="tepercaya">Orang dewasa tepercaya</h2>
        <ul className={styles.helpPeople}>
          {trusted.map(({ Icon, who, tone }) => (
            <li key={who} className={styles[tone]}><span className={styles.repIcon} aria-hidden="true"><Icon size={24} /></span>{who}</li>
          ))}
        </ul>
        <div className={styles.helpTips}>
          <p><strong>Katakan dengan kata-katamu sendiri.</strong> Kamu tidak perlu sempurna.</p>
          <p><strong>Belum dibantu?</strong> Ceritakan ke orang dewasa tepercaya lainnya. Ini bukan salahmu.</p>
        </div>
      </section>

      {lessons.length > 0 && (
        <section className={styles.section} aria-labelledby="aman">
          <h2 id="aman">Belajar aman bersama</h2>
          <ul className={`${styles.list} ${styles.helpLessons}`}>
            {lessons.map((lesson) => (
              <li key={lesson.id}><Link href={quizzes[lesson.id].href} className={styles.row}>
                <span className={`${styles.bubble} ${styles[lesson.tone]}`}><LessonIcon lesson={lesson} size={52} /></span>
                <span className={styles.rowBody}><strong>{lesson.title}</strong><small>{lesson.lead}</small></span>
                <ChevronRight className={styles.rowEnd} size={22} aria-hidden="true" />
              </Link></li>
            ))}
          </ul>
        </section>
      )}

      <p className={styles.notice}>Safe Space (ruang bercerita) hanya untuk pelajar kelas 7 ke atas. Untuk kelas SD, ceritakan ke orang dewasa tepercaya atau pakai Lapor Bantuan.</p>
    </>
  );
}
