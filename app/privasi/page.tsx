import type { Metadata } from 'next';
import {
  BookOpen, Eye, EyeOff, KeyRound, LifeBuoy, Lock, MessageCircleHeart, School, ShieldCheck, Smartphone, UserRound, Users,
} from 'lucide-react';
import { InfoBullets, InfoLinks, InfoList, InfoPage, InfoSection } from '@/components/info/info-page';

export const metadata: Metadata = {
  title: 'Privasi — SAVORA',
  description: 'Data apa yang disimpan SAVORA, siapa yang bisa melihatnya, dan apa yang tidak pernah dibagikan.',
};

const blue = 'bg-[#E6F0FD] text-[#1D57A5]';
const yellow = 'bg-[#FFF4D6] text-[#A06A00]';
const purple = 'bg-[#F0EBFD] text-[#6B46C1]';
const green = 'bg-[#E3F6EC] text-[#1E7A4C]';
const red = 'bg-[#FDECEC] text-[#B42318]';

export default function PrivasiPage() {
  return (
    <InfoPage eyebrow="Privasi" title="Datamu, dan siapa yang bisa melihatnya" pose="support"
      lede="Kami jelaskan dengan bahasa sederhana: apa yang disimpan, untuk apa, dan siapa yang boleh membukanya.">

      <InfoSection id="disimpan" title="Apa yang disimpan">
        <InfoList items={[
          { icon: School, tone: yellow, title: 'Data dari sekolah', text: 'Nama panggilan, kelas, jenjang, dan kode siswa dari sekolahmu. Email sekolah hanya kalau sekolah mengisinya.' },
          { icon: KeyRound, tone: blue, title: 'Cara masuk', text: 'Nama pengguna dan cara masukmu. Kalau pakai Google, akunmu dihubungkan lewat nomor akun Google, bukan cuma alamat email. PIN dan kata sandi tidak disimpan dalam bentuk aslinya.' },
          { icon: Smartphone, tone: purple, title: 'HP yang didaftarkan (SD)', text: 'Nama perangkat dan kapan terakhir dipakai, supaya PIN hanya bisa dipakai di HP keluargamu.' },
          { icon: BookOpen, tone: green, title: 'Belajar dan bertumbuh', text: 'Hasil latihan, XP, level, dan tantangan. Untuk SMA juga minat, rencana, dan jurnal refleksi.' },
          { icon: MessageCircleHeart, tone: red, title: 'Cerita dan laporan', text: 'Cerita di Safe Space beserta nama samarannya, tanggapan, dan laporan yang kamu kirim.' },
          { icon: ShieldCheck, tone: blue, title: 'Catatan keamanan', text: 'Catatan siapa melakukan apa (misalnya kode dibuat atau akun diubah), dan jumlah percobaan masuk untuk mencegah tebak-tebakan kata sandi.' },
        ]} />
      </InfoSection>

      <InfoSection id="melihat" title="Siapa yang bisa melihat">
        <InfoList items={[
          { icon: UserRound, tone: blue, title: 'Kamu', text: 'Progres, cerita, dan status laporanmu sendiri.' },
          { icon: Lock, tone: purple, title: 'Hanya kamu', text: 'Minat, rencana, dan jurnal refleksi SMA. Guru tidak bisa membukanya.' },
          { icon: Users, tone: green, title: 'Teman', text: 'Hanya cerita yang sudah diperiksa moderator, dengan nama samaran. Tidak ada pesan langsung, jumlah suka, atau pengikut.' },
          { icon: Eye, tone: yellow, title: 'Moderator', text: 'Isi cerita dan tanggapan, tanpa nama penulisnya.' },
          { icon: School, tone: blue, title: 'Wali kelas dan admin sekolah', text: 'Data akun siswa di sekolahnya: nama panggilan, kelas, status akun, dan cara masuk. Wali kelas hanya kelasnya sendiri. Sebelum membuka data ini, staf wajib verifikasi dua langkah.' },
          { icon: LifeBuoy, tone: red, title: 'Petugas yang ditugaskan', text: 'Laporan hanya dibuka petugas yang ditugaskan menangani. Catatan internal petugas tidak ditampilkan ke siapa pun selain petugas.' },
        ]} />
      </InfoSection>

      <InfoSection id="tidak" title="Yang tidak kami lakukan">
        <InfoList items={[
          { icon: EyeOff, tone: green, title: 'Tidak ada iklan atau pelacak', text: 'Prototipe ini tidak memasang iklan atau alat pelacak pengunjung, dan data tidak dijual.' },
          { icon: EyeOff, tone: green, title: 'Tidak meminta dokumen identitas', text: 'Tidak ada foto KTP, akta, atau kartu keluarga.' },
          { icon: EyeOff, tone: green, title: 'Tidak memberi akses karena pilihan di layar', text: 'Jenjang dan peran ditentukan oleh sekolah lewat server, bukan dari tombol yang kamu pilih.' },
        ]} />
      </InfoSection>

      <InfoSection id="perlu-tahu" title="Yang perlu kamu tahu">
        <InfoBullets items={[
          'Nama samaran tidak menjamin kamu sama sekali tidak dikenali. Isi cerita bisa membuat orang menebak, jadi jangan sebut nama, sekolah, atau alamat.',
          'Kalau ada bahaya, pihak yang berwenang dapat membuka data sesuai prosedur.',
          'Kalau kamu pindah, lulus, atau keluar, sekolah bisa mengakhiri keanggotaanmu. Prototipe ini belum punya tombol hapus akun sendiri; minta bantuan admin sekolah.',
        ]} />
      </InfoSection>

      <InfoSection id="lanjut" title="Baca juga">
        <InfoLinks links={[
          { href: '/orang-tua', icon: Users, title: 'Info untuk orang tua', text: 'Izin, pendampingan, dan cara bertanya ke sekolah' },
          { href: '/ketentuan', icon: ShieldCheck, title: 'Ketentuan penggunaan', text: 'Aturan pakai SAVORA' },
        ]} />
      </InfoSection>
    </InfoPage>
  );
}
