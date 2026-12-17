import Link from 'next/link';
import { ClipboardList, MessageSquareQuote, RefreshCw, UsersRound } from 'lucide-react';
import type { StudentType } from '@/components/student-app/student-shell';
import { StudentTitle } from '@/components/student-app/student-ui';
import styles from '@/components/student-app/teen.module.css';

const steps = [
  { Icon: UsersRound, tone: 't_blue', title: 'Pilih orangnya', text: 'Orang tua atau wali, wali kelas, guru BK, atau orang dewasa lain yang membuatmu merasa aman.' },
  { Icon: MessageSquareQuote, tone: 't_purple', title: 'Mulai dengan satu kalimat', text: '"Boleh aku cerita sesuatu? Ada hal yang bikin aku nggak nyaman." Kamu tidak perlu langsung cerita semuanya.' },
  { Icon: ClipboardList, tone: 't_teal', title: 'Bawa catatan kalau bisa', text: 'Kapan, di mana, dan apa yang terjadi. Simpan tangkapan layar kalau aman, tapi jangan sebarkan.' },
  { Icon: RefreshCw, tone: 't_orange', title: 'Belum didengar? Coba orang lain', text: 'Kalau orang pertama belum membantu, cerita ke orang dewasa lain. Ini bukan salahmu.' },
] as const;

// In-app guide to asking a trusted adult for help (no jump to the website).
export function TrustedAdultView({ type }: { type: StudentType }) {
  const base = `/${type}/app`;
  return (
    <>
      <StudentTitle title="Orang tepercaya" back={`${base}/bantuan`} subtitle="Cara meminta bantuan ke orang dewasa." />
      <ol className={styles.list} style={{ marginTop: 14 }}>
        {steps.map(({ Icon, tone, title, text }) => (
          <li key={title} className={styles.spot} style={{ marginTop: 0, alignItems: 'flex-start' }}>
            <span className={`${styles.icon} ${styles[tone]}`} aria-hidden="true"><Icon size={22} /></span>
            <div><strong>{title}</strong><span className={styles.meta} style={{ display: 'block', lineHeight: 1.55 }}>{text}</span></div>
          </li>
        ))}
      </ol>
      <p className={styles.safety}><span>Dalam bahaya sekarang? Pergi ke tempat aman dan minta tolong orang dewasa terdekat atau layanan darurat setempat. Mau mencatat kejadiannya? <Link href={`${base}/lapor`}>Lapor kejadian</Link>.</span></p>
    </>
  );
}
