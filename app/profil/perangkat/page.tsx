import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AccountFrame } from '@/components/student-app/account-frame';
import { SubmitButton } from '@/components/auth/submit-button';
import styles from '@/components/auth/auth.module.css';
import { readSession } from '@/lib/auth/session';
import { createSupabaseClient } from '@/lib/supabase/server';
import { revokeDevice, signOutEverywhere } from './actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Perangkat dan sesi — SAVORA' };

type Device = { id: string; label: string | null; created_at: string; last_seen_at: string | null; revoked_at: string | null };
const date = (value: string | null) => (value ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' }).format(new Date(value)) : 'belum pernah');

export default async function DevicesPage({ searchParams }: { searchParams: Promise<{ galat?: string; info?: string }> }) {
  const session = await readSession();
  if (!session.signedIn) redirect('/app');
  const { galat, info } = await searchParams;
  const client = await createSupabaseClient(false);
  const result = client ? await client.rpc('my_devices') : null;
  const devices = (!result || result.error || !Array.isArray(result.data) ? [] : result.data) as Device[];

  return (
    <AccountFrame back="/profil/masuk" title="Perangkat dan sesi" lede="HP atau komputer hilang? Cabut perangkatnya di sini, lalu keluar dari semua perangkat.">
      {galat && <p className={styles.error} role="alert">Permintaan belum berhasil. Coba lagi atau minta bantuan sekolah.</p>}
      {info === 'dicabut' && <p className={styles.success} role="status">Perangkat sudah dicabut. PIN tidak bisa lagi dipakai di perangkat itu.</p>}

      <h2 className={styles.subtitle}>Perangkat terdaftar untuk PIN</h2>
      {devices.length === 0 ? (
        <p className={styles.hint}>Belum ada perangkat terdaftar. Perangkat hanya dipakai untuk akun SD yang masuk dengan PIN.</p>
      ) : (
        <ul className={styles.devices}>
          {devices.map((device) => (
            <li key={device.id} className={styles.device}>
              <span>
                <strong>{device.label ?? 'Perangkat'}</strong>
                <small>Didaftarkan {date(device.created_at)} · terakhir dipakai {date(device.last_seen_at)}{device.revoked_at ? ' · sudah dicabut' : ''}</small>
              </span>
              {!device.revoked_at && (
                <form action={revokeDevice}>
                  <input type="hidden" name="id" value={device.id} />
                  <button type="submit" className={styles.danger}>Cabut</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}

      <h2 className={styles.subtitle}>Sesi</h2>
      <p className={styles.hint}>Mengakhiri sesi di semua perangkat, termasuk yang ini. Kamu perlu masuk lagi.</p>
      <form action={signOutEverywhere} className={styles.form}>
        <SubmitButton variant="secondary" pending="Mengakhiri…">Keluar dari semua perangkat</SubmitButton>
      </form>
      </AccountFrame>
  );
}
