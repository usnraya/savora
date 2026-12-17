import type { Metadata } from 'next';
import Link from 'next/link';
import { IdCard, KeyRound, LockKeyhole, ShieldCheck, Smartphone, UserRound } from 'lucide-react';
import { AppEntry, entryStyles as e } from '@/components/auth/app-entry';
import styles from '@/components/auth/auth.module.css';

export const metadata: Metadata = { title: 'Lupa akses — SAVORA' };

type Level = 'sd' | 'smp' | 'sma';
const levels: Level[] = ['sd', 'smp', 'sma'];

// Only the problems that fit the level: SD uses a PIN, SMP/SMA a password or Google.
const options = (level: Level | null) => [
  { icon: UserRound, tone: styles.helpBlue, title: 'Lupa nama pengguna', text: 'Tanya ke guru atau wali kelasmu. Mereka akan kasih tahu secara pribadi.' },
  ...(level !== 'smp' && level !== 'sma' ? [{ icon: KeyRound, tone: styles.helpYellow, title: 'Lupa PIN', text: 'Minta bantuan orang tua. Sekolah bisa kasih kode reset sekali pakai.' }] : []),
  ...(level !== 'sd' ? [{ icon: LockKeyhole, tone: styles.helpPurple, title: 'Lupa kata sandi', text: 'Minta kode reset ke admin sekolah. Kalau masuk dengan Google, pulihkan kata sandinya lewat Google.' }] : []),
  { icon: Smartphone, tone: styles.helpRed, title: level === 'sd' ? 'HP atau kartu hilang' : 'HP hilang', text: 'Lapor ke sekolah supaya HP atau kartu lama tidak bisa dipakai lagi.' },
];

export default async function PulihkanPage({ searchParams }: { searchParams: Promise<{ jenjang?: string }> }) {
  const { jenjang } = await searchParams;
  const level = levels.find((l) => l === jenjang) ?? null;
  const resetKind = level === 'sd' ? '?jenis=pin' : level ? '?jenis=sandi' : '';
  return (
    <AppEntry tone={level ?? 'home'} back={level ? `/masuk?jenjang=${level}` : '/app'} backLabel="Kembali"
      title="Lupa akses?" lede="Tidak apa-apa, lupa itu wajar. Pilih yang paling sesuai.">
      <div className={e.card}>
        <ul className={styles.helpList}>
          {options(level).map(({ icon: Icon, tone, title, text }) => (
            <li key={title} className={styles.helpItem}>
              <span className={`${styles.helpIcon} ${tone}`}><Icon size={20} aria-hidden="true" /></span>
              <span><strong>{title}</strong><small>{text}</small></span>
            </li>
          ))}
        </ul>
        <Link href={`/pulihkan/kode${resetKind}`} className={`${styles.primary} ${styles.spaced}`}>
          <IdCard size={19} aria-hidden="true" /> Saya punya kode reset
        </Link>
      </div>
      <p className={e.tip}><ShieldCheck size={16} aria-hidden="true" /> Guru dan admin tidak bisa melihat PIN atau kata sandimu. Jangan kasih tahu siapa pun.</p>
    </AppEntry>
  );
}
