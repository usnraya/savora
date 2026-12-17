import type { Metadata } from 'next';
import { AppEntry, entryStyles as e } from '@/components/auth/app-entry';
import { CardScanner } from '@/components/auth/card-scanner';

export const metadata: Metadata = { title: 'Pindai kartu — SAVORA' };

export default function KartuPage() {
  return (
    <AppEntry tone="sd" back="/masuk?jenjang=sd" backLabel="Kembali" title="Pindai kartu siswa" lede="Kartu cuma menggantikan nama pengguna. Kamu tetap perlu PIN, dan hanya bisa masuk di HP atau laptop yang sudah didaftarkan.">
      <div className={e.card}>
      <CardScanner />
      </div>
    </AppEntry>
  );
}
