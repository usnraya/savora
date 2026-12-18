import { BookOpen, FileText, HeartHandshake, LifeBuoy } from 'lucide-react';
import { HeroKid } from '@/components/student-app/hero-kid';
import { Row, StudentNotice, StudentTitle } from '@/components/student-app/student-ui';
import styles from '@/components/student-app/app.module.css';

export default function Help() {
  return (
    <>
      <StudentTitle title="Savora Shield" back="/smp/app" subtitle="Kamu tidak harus menghadapi semuanya sendirian." />
      <section className={styles.studentHero} aria-label="Panduan bantuan">
        <div><h2>Butuh bantuan?</h2><p>Cerita, lapor, atau cari langkah yang bisa kamu lakukan.</p></div>
        <div className={styles.studentHeroArt}><HeroKid level="smp" who="putri" /></div>
      </section>
      <StudentNotice safety>Jika ada bahaya sekarang, pergi ke tempat aman dan segera hubungi orang dewasa tepercaya atau layanan darurat setempat. SAVORA bukan layanan darurat. Prototipe ini tidak menerima laporan nyata.</StudentNotice>
      <section className={styles.studentSection} aria-labelledby="pilihan"><h2 id="pilihan">Pilihan bantuan</h2>
        <ul className={styles.studentList}>
          <li><Row href="/smp/app/lapor" icon={<FileText size={22} aria-hidden="true" />} title="Lapor kejadian" text="Buat laporan fiktif dan lihat perkembangannya." /></li>
          <li><Row href="/smp/app/bantuan/orang-tepercaya" icon={<LifeBuoy size={22} aria-hidden="true" />} title="Bicara dengan orang tepercaya" text="Panduan meminta bantuan kepada orang dewasa." /></li>
          <li><Row href="/smp/app/safe-space" icon={<HeartHandshake size={22} aria-hidden="true" />} title="Safe Space" text="Cerita dan dukungan yang dimoderasi." /></li>
          <li><Row href="/smp/app/belajar/smp-keamanan-digital" icon={<BookOpen size={22} aria-hidden="true" />} title="Belajar tentang keamanan" text="Jejak digital, hoaks, dan menjaga privasi." /></li>
        </ul>
      </section>
    </>
  );
}
