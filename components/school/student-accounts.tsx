import Link from 'next/link';
import type { AdminSchool } from '@/lib/school/admin';
import styles from './school.module.css';

const tabs = [
  { href: '/sekolah/akun-siswa', label: 'Daftar siswa', admin: false },
  { href: '/sekolah/akun-siswa/kelas', label: 'Komputer kelas', admin: false },
  { href: '/sekolah/akun-siswa/impor', label: 'Impor siswa', admin: true },
  { href: '/sekolah/akun-siswa/kebijakan', label: 'Kebijakan login', admin: true },
  { href: '/sekolah/akun-siswa/staf', label: 'Staf', admin: true },
  { href: '/sekolah/akun-siswa/fitur', label: 'Program, tugas, BK', admin: false },
];
export const roleText: Record<string, string> = { school_admin: 'Admin sekolah', recovery_officer: 'Petugas pemulihan', homeroom: 'Wali kelas', counselor: 'Guru BK' };

export function AccountsHeader({ current, schools, school }: { current: string; schools: AdminSchool[]; school: AdminSchool }) {
  return (
    <>
      <p className={styles.eyebrow}>AKUN SISWA</p>
      <h1 className={styles.title}>Akun siswa · {school.name}</h1>
      {school.role && <p className={styles.badge}>{roleText[school.role]}</p>}
      <p className={styles.intro}>Siapkan akun siswa, bagikan kode aktivasi secara pribadi, dan atur cara masuk. Admin tidak pernah melihat PIN atau kata sandi siswa.</p>
      {schools.length > 1 && (
        <nav aria-label="Pilih sekolah" className={styles.actions}>
          {schools.map((s) => <Link key={s.id} href={`${current}?sekolah=${s.id}`} className={s.id === school.id ? styles.button : styles.buttonQuiet} aria-current={s.id === school.id ? 'true' : undefined}>{s.name}</Link>)}
        </nav>
      )}
      <nav aria-label="Bagian akun siswa" className={styles.tabs}>
        {tabs.filter((tab) => !tab.admin || school.role === 'school_admin').map((tab) => <Link key={tab.href} href={`${tab.href}?sekolah=${school.id}`} aria-current={tab.href === current ? 'page' : undefined}>{tab.label}</Link>)}
      </nav>
    </>
  );
}

export function NotAdmin() {
  return (
    <>
      <p className={styles.eyebrow}>AKUN SISWA</p>
      <h1 className={styles.title}>Akun siswa</h1>
      <section className={styles.panel} style={{ marginTop: 24 }}>
        <h2>Akun ini belum ditugaskan sebagai staf sekolah</h2>
        <p>Pengelolaan akun siswa hanya untuk staf sekolah terverifikasi. Memilih peran di aplikasi tidak memberi akses.</p>
        <ul>
          <li>Wali kelas atau petugas pemulihan: minta kode staf ke admin sekolah, lalu buka <Link href="/gabung-staf">Gabung sebagai staf</Link>.</li>
          <li>Sekolah belum terdaftar: <Link href="/daftar-sekolah">Daftarkan sekolah</Link> untuk diverifikasi tim SAVORA.</li>
        </ul>
      </section>
    </>
  );
}

// Staff without a multi-factor session see nothing until they finish MFA.
export function MfaRequired({ back }: { back: string }) {
  return (
    <>
      <p className={styles.eyebrow}>AKUN SISWA</p>
      <h1 className={styles.title}>Lindungi akunmu dulu</h1>
      <section className={styles.panel} style={{ marginTop: 24 }}>
        <h2>Verifikasi dua langkah diperlukan</h2>
        <p>Data siswa hanya dibuka setelah kamu memasukkan kode dari aplikasi autentikator (misalnya Google Authenticator atau Microsoft Authenticator). Ini mencegah orang lain masuk walaupun kata sandimu bocor.</p>
        <p className={styles.actions}><Link href={`/keamanan?kembali=${encodeURIComponent(back)}`} className={styles.button}>Atur atau masukkan kode verifikasi</Link></p>
      </section>
    </>
  );
}

export function AdminOnly() {
  return (
    <section className={styles.panel} style={{ marginTop: 20 }}>
      <h2>Khusus admin sekolah</h2>
      <p>Bagian ini hanya untuk admin sekolah. Wali kelas dan petugas pemulihan bisa memakai Daftar siswa dan Komputer kelas.</p>
    </section>
  );
}

const flashes: Record<string, string> = {
  'kode-dibatalkan': 'Kode dibatalkan. Kode lama tidak bisa dipakai lagi.',
  'kartu-dicabut': 'Kartu QR dicabut. Kartu itu tidak bisa dipakai lagi.',
  persetujuan: 'Persetujuan dicatat.',
  'keanggotaan-berakhir': 'Keanggotaan diakhiri. Akses kelas, Google sekolah, kode terbuka, dan sesi siswa di sekolah ini sudah dicabut.',
  tersimpan: 'Kebijakan login tersimpan. Berlaku untuk masuk berikutnya.',
  'staf-berakhir': 'Penugasan staf diakhiri. Aksesnya berhenti sekarang.',
  'undangan-dibatalkan': 'Kode staf dibatalkan.',
  disetujui: 'Sesi komputer kelas disetujui.',
  ditolak: 'Permintaan sesi ditolak.',
  diakhiri: 'Sesi komputer kelas diakhiri.',
  'program-terbit': 'Program terbit dan tampil di Sekolahku siswa.',
  'program-diarsipkan': 'Program diarsipkan dan tidak tampil lagi.',
  'tugas-terbit': 'Tugas terkirim ke Sekolahku siswa di kelas itu.',
  'tugas-diarsipkan': 'Tugas diarsipkan.',
  'bk-diperbarui': 'Permintaan BK diperbarui. Siswa melihat status dan jadwalnya di Sekolahku.',
};
const failures: Record<string, string> = {
  ditolak: 'Permintaan ditolak: data ini bukan milik sekolah yang kamu kelola. Kejadian dicatat.',
  konfirmasi: 'Centang konfirmasi dulu sebelum mengakhiri keanggotaan.',
  domain_required: 'Isi minimal satu domain Google sekolah untuk mengizinkan Google institusi.',
  invalid_domain: 'Format domain belum benar, contoh: sekolah.sch.id',
  no_method: 'Sisakan minimal satu cara masuk.',
  mfa_required: 'Selesaikan verifikasi dua langkah dulu.',
  self: 'Kamu tidak bisa mengakhiri penugasanmu sendiri.',
  invalid: 'Isian belum lengkap atau belum sesuai. Periksa judul (3–80 karakter) dan tanggal.',
  not_found: 'Data itu sudah berubah. Muat ulang halaman.',
};

export function Flash({ info, galat }: { info?: string; galat?: string }) {
  if (galat) return <p className={styles.formError} role="alert">{failures[galat] ?? 'Permintaan belum berhasil. Coba lagi.'}</p>;
  if (info && flashes[info]) return <p className={styles.formOk} role="status">{flashes[info]}</p>;
  return null;
}
