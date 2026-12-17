import type { Metadata } from 'next';
import { KeyRound, ShieldCheck, Smartphone } from 'lucide-react';
import { AppEntry, EntryRows, entryStyles as e } from '@/components/auth/app-entry';
import { GoogleMark } from '@/components/auth/google-mark';
import styles from '@/components/auth/auth.module.css';

export const metadata: Metadata = { title: 'Aktifkan akun — SAVORA' };

type Level = 'sd' | 'smp' | 'sma';
const order: Level[] = ['sd', 'smp', 'sma'];
const names: Record<Level, string> = { sd: 'SD', smp: 'SMP', sma: 'SMA' };

// One level's ways to activate. SD: PIN with a parent. SMP/SMA: Google, or a username from the school.
function LevelWays({ level, heading }: { level: Level; heading: boolean }) {
  return (
    <section className={e.card} aria-label={`Aktivasi ${names[level]}`}>
      {heading && <h2 className={e.sheetTitle}>{names[level]}</h2>}
      {level === 'sd' ? (
        <EntryRows label="Cara aktivasi SD" rows={[
          { href: '/aktivasi/sd', icon: <KeyRound size={20} />, title: 'Buat PIN', note: 'Pertama kali, bersama orang tua' },
          { href: '/aktivasi/perangkat', icon: <Smartphone size={20} />, title: 'Daftarkan HP baru', note: 'Akun sudah aktif, ganti atau tambah HP' },
        ]} />
      ) : (
        <>
          <form action="/auth/google" method="post" className={styles.googleForm}>
            <input type="hidden" name="jenjang" value={level} />
            <button type="submit" className={styles.google}><GoogleMark /> {level === 'smp' ? 'Lanjut dengan Google' : 'Aktifkan dengan Google'}</button>
          </form>
          <p className={styles.googleHint}>{level === 'smp' ? 'Belum punya akun? Google juga bisa dipakai untuk daftar sendiri.' : 'Biasanya akun Google sekolahmu.'}</p>
          <p className={styles.divider}><span>atau</span></p>
          <EntryRows label={`Cara aktivasi ${names[level]}`} rows={[
            { href: '/aktivasi/nama-pengguna', icon: <KeyRound size={20} />, title: 'Pakai nama pengguna', note: 'Masukkan kode dari sekolah, lalu buat kata sandi' },
          ]} />
        </>
      )}
    </section>
  );
}

export default async function AktivasiPage({ searchParams }: { searchParams: Promise<{ jenjang?: string }> }) {
  const { jenjang } = await searchParams;
  const level = order.find((l) => l === jenjang) ?? null;
  return (
    <AppEntry tone={level ?? 'home'} back={level ? `/masuk?jenjang=${level}` : '/app'} backLabel="Kembali"
      kicker={level ? `Jenjang ${names[level]}` : undefined} title="Aktifkan akunmu"
      lede={level === 'sd' ? 'Kerjakan bersama orang tua. Siapkan kode dari sekolah.' : 'Siapkan kode aktivasi dari sekolahmu.'}>
      {level ? <LevelWays level={level} heading={false} /> : order.map((l) => <LevelWays key={l} level={l} heading />)}
      <p className={e.tip}><ShieldCheck size={16} aria-hidden="true" /> Kode hanya untukmu. Jangan bagikan ke teman atau grup kelas.</p>
    </AppEntry>
  );
}
