import type { Metadata } from 'next';
import {
  Backpack, GraduationCap, KeyRound, Laptop, LifeBuoy, Monitor, QrCode, School, ShieldCheck, Smartphone, UserRound, Users, Wifi,
} from 'lucide-react';
import { GoogleMark } from '@/components/auth/google-mark';
import { InfoLinks, InfoList, InfoPage, InfoSection } from '@/components/info/info-page';

export const metadata: Metadata = {
  title: 'Yang perlu disiapkan — SAVORA',
  description: 'Daftar yang perlu disiapkan sebelum mengaktifkan dan memakai akun SAVORA, untuk SD, SMP, SMA, dan guru.',
};

const blue = 'bg-[#E6F0FD] text-[#1D57A5]';
const yellow = 'bg-[#FFF4D6] text-[#A06A00]';
const purple = 'bg-[#F0EBFD] text-[#6B46C1]';
const green = 'bg-[#E3F6EC] text-[#1E7A4C]';

function Google() {
  return <span className="inline-flex size-[22px] items-center justify-center"><GoogleMark /></span>;
}

export default function PersiapanPage() {
  return (
    <InfoPage eyebrow="Sebelum mulai" title="Yang perlu disiapkan" pose="learning"
      lede="Akun SAVORA dibuat oleh sekolahmu. Cek dulu daftar di bawah sesuai jenjangmu, supaya aktivasinya lancar.">

      <nav className="mt-5 flex flex-wrap gap-2" aria-label="Lompat ke jenjang">
        {[['#sd', 'SD'], ['#smp-sma', 'SMP dan SMA'], ['#kelas', 'Komputer kelas'], ['#guru', 'Guru dan staf']].map(([href, label]) => (
          <a key={href} href={href} className="inline-flex min-h-10 items-center rounded-full border border-[#DCE5F0] bg-white px-4 text-sm font-semibold text-[#1D57A5] hover:border-[#B8C7D8] focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1D57A5]">{label}</a>
        ))}
      </nav>

      <InfoSection id="semua" title="Untuk semua" lede="Ini yang dibutuhkan siapa pun.">
        <InfoList items={[
          { icon: Smartphone, tone: blue, title: 'HP atau laptop', text: 'Bisa dibuka lewat browser seperti Chrome atau Safari. Mau dipasang sebagai aplikasi juga boleh, tapi tidak wajib.' },
          { icon: Wifi, tone: green, title: 'Internet', text: 'SAVORA belum bisa dipakai tanpa internet.' },
          { icon: School, tone: yellow, title: 'Sekolahmu sudah terdaftar', text: 'Kalau sekolahmu belum memakai SAVORA, kamu belum bisa membuat akun sendiri. Tanyakan ke wali kelas.' },
        ]} />
      </InfoSection>

      <InfoSection id="sd" title="Siswa SD (kelas 1–6)" lede="Aktivasi dikerjakan bareng orang tua atau pendamping.">
        <InfoList items={[
          { icon: KeyRound, tone: yellow, title: 'Nama pengguna dan kode aktivasi', text: 'Keduanya dari sekolah, biasanya lewat wali kelas. Contoh nama pengguna: awan274.' },
          { icon: Users, tone: purple, title: 'Orang tua atau pendamping', text: 'Menemani saat aktivasi dan saat mendaftarkan HP baru.' },
          { icon: Smartphone, tone: blue, title: 'HP atau laptop di rumah', text: 'Perangkat ini didaftarkan untuk akunmu. Di perangkat lain, kamu perlu kode HP baru dari sekolah.' },
          { icon: Backpack, tone: green, title: 'PIN 6 angka', text: 'Kamu buat sendiri saat aktivasi. Pilih yang mudah diingat, tapi jangan tanggal lahir atau 123456.' },
          { icon: QrCode, tone: blue, title: 'Kartu QR (kalau ada)', text: 'Sebagian sekolah memberi kartu siswa ber-QR. Kartu ini menggantikan mengetik nama pengguna. HP perlu kamera untuk memindainya.' },
        ]} />
        <InfoLinks links={[
          { href: '/aktivasi/sd', icon: KeyRound, title: 'Aktifkan akun SD', text: 'Buat PIN bersama orang tua' },
          { href: '/aktivasi/perangkat', icon: Smartphone, title: 'Daftarkan HP baru', text: 'Pakai kode HP baru dari sekolah' },
        ]} />
      </InfoSection>

      <InfoSection id="smp-sma" title="Siswa SMP dan SMA" lede="Pilih salah satu cara masuk. Dua-duanya butuh kode aktivasi dari sekolah.">
        <InfoList items={[
          { icon: KeyRound, tone: yellow, title: 'Kode aktivasi', text: 'Dari wali kelas atau admin sekolah. Contoh: SVR-1234. Kode hanya untukmu dan hanya bisa dipakai sekali.' },
          { icon: Google, tone: 'bg-white border border-[#E2EBF4]', title: 'Cara 1: akun Google', text: (
            <>Pakai akun Google sekolah (misalnya yang berakhiran nama sekolahmu) atau akun Google pribadi. Akun pribadi hanya bisa dipakai kalau sekolahmu mengizinkan dan sudah mencatat izin orang tuamu. Setelah itu, selalu masuk dengan akun Google yang sama.</>
          ) },
          { icon: UserRound, tone: blue, title: 'Cara 2: nama pengguna', text: 'Kalau tidak pakai Google, kamu memakai nama pengguna dari sekolah dan membuat kata sandi sendiri.' },
        ]} />
        <InfoLinks links={[
          { href: '/aktivasi', icon: GraduationCap, title: 'Aktifkan akun SMP atau SMA', text: 'Pilih Google atau nama pengguna' },
        ]} />
      </InfoSection>

      <InfoSection id="kelas" title="Di komputer kelas" lede="Untuk komputer bersama di sekolah, misalnya di lab.">
        <InfoList items={[
          { icon: Monitor, tone: blue, title: 'Izin dari guru', text: 'Setelah kamu masuk, layar menampilkan angka. Tunjukkan ke gurumu supaya disetujui. Sesi berakhir sendiri setelah waktunya habis.' },
          { icon: ShieldCheck, tone: green, title: 'Jangan lupa keluar', text: 'Tekan Keluar setelah selesai, supaya teman berikutnya tidak memakai akunmu.' },
        ]} />
      </InfoSection>

      <InfoSection id="guru" title="Guru dan staf sekolah">
        <InfoList items={[
          { icon: KeyRound, tone: yellow, title: 'Kode staf', text: 'Dari admin sekolah, untuk bergabung ke sekolahmu di SAVORA.' },
          { icon: Laptop, tone: blue, title: 'Email dan kata sandi', text: 'Akun ini khusus untuk staf. Masuknya lewat Portal sekolah, bukan halaman masuk siswa.' },
          { icon: ShieldCheck, tone: purple, title: 'Aplikasi autentikator di HP', text: 'Misalnya Google Authenticator atau Microsoft Authenticator. Wajib untuk verifikasi dua langkah sebelum membuka data siswa.' },
          { icon: School, tone: green, title: 'Sekolah belum terdaftar?', text: 'Calon admin sekolah bisa mendaftarkan sekolah. Tim SAVORA memeriksa pendaftaran dulu sebelum akun siswa bisa disiapkan.' },
        ]} />
        <InfoLinks links={[
          { href: '/portal', icon: Laptop, title: 'Masuk untuk sekolah', text: 'Portal guru dan staf' },
          { href: '/gabung-staf', icon: KeyRound, title: 'Punya kode staf?', text: 'Gabung ke sekolahmu' },
          { href: '/daftar-sekolah', icon: School, title: 'Daftarkan sekolah', text: 'Untuk calon admin sekolah' },
        ]} />
      </InfoSection>

      <InfoSection id="lupa" title="Ada yang hilang atau lupa?">
        <InfoLinks links={[
          { href: '/pulihkan', icon: LifeBuoy, title: 'Lupa akses', text: 'Nama pengguna, PIN, atau kata sandi' },
          { href: '/orang-tua', icon: Users, title: 'Info untuk orang tua', text: 'Data apa yang disimpan dan siapa yang bisa melihatnya' },
        ]} />
      </InfoSection>
    </InfoPage>
  );
}
