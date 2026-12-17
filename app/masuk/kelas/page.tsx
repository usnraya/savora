import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { Smartphone } from 'lucide-react';
import { AppEntry, EntryRows, entryStyles as e } from '@/components/auth/app-entry';
import { SubmitButton } from '@/components/auth/submit-button';
import styles from '@/components/auth/auth.module.css';
import { claimClassroomSession, classroomRequestCookie, classroomStatus } from '@/lib/auth/classroom';
import { cookieBase } from '@/lib/auth/signed-cookie';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Izin guru untuk komputer kelas — SAVORA' };

async function start() {
  'use server';
  redirect((await claimClassroomSession()) ? '/app' : '/masuk/kelas?galat=1');
}

async function cancel() {
  'use server';
  (await cookies()).set(classroomRequestCookie, '', { ...cookieBase, maxAge: 0 });
  redirect('/masuk?jenjang=sd');
}

export default async function ClassroomWaitPage({ searchParams }: { searchParams: Promise<{ galat?: string }> }) {
  const { galat } = await searchParams;
  const state = await classroomStatus();
  if (!state || state.status === 'unknown') redirect('/masuk?jenjang=sd');

  if (state.status === 'approved') {
    return (
      <AppEntry tone="sd" title="Gurumu sudah setuju" lede="Sesi di komputer ini berlaku sebentar saja dan berakhir otomatis. Jangan lupa keluar setelah selesai.">
        <div className={e.card}>
        {galat && <p className={styles.error} role="alert">Sesi belum bisa dimulai. Minta gurumu menyetujui lagi.</p>}
        <form action={start} className={styles.form}><SubmitButton pending="Membuka…">Mulai</SubmitButton></form>
        </div>
    </AppEntry>
    );
  }

  if (state.status === 'denied' || state.status === 'expired' || state.status === 'ended' || state.status === 'claimed') {
    return (
      <AppEntry tone="sd" title={state.status === 'denied' ? 'Gurumu belum mengizinkan' : 'Permintaan sudah berakhir'} lede="Tidak apa-apa. Kamu bisa mencoba masuk lagi, atau bertanya ke gurumu dulu.">
        <div className={e.card}>
        <form action={cancel} className={styles.form}><SubmitButton variant="secondary">Kembali ke halaman masuk</SubmitButton></form>
        </div>
    </AppEntry>
    );
  }

  return (
    <AppEntry tone="sd" title="Tunjukkan angka ini ke gurumu" lede="PIN-mu benar. Karena ini komputer bersama, gurumu perlu kasih izin dulu.">
      {/* Re-checks every 5 seconds without scripts. */}
      <meta httpEquiv="refresh" content="5" />
      <div className={e.card}>
        <p className={styles.pairing} aria-label={`Angka pasangan ${state.pairing?.split('').join(' ')}`}>{state.pairing}</p>
        <p className={styles.hint} role="status">Menunggu persetujuan guru… Halaman ini memeriksa sendiri.</p>
        <form action={cancel} className={styles.links}><button type="submit" className={styles.linkButton}>Batal</button></form>
      </div>
      <EntryRows label="Pilihan lain" rows={[
        { href: '/aktivasi/perangkat', icon: <Smartphone size={20} />, title: 'Ini HP atau komputer keluarga?', note: 'Daftarkan perangkat ini pakai kode dari sekolah' },
      ]} />
    </AppEntry>
  );
}
