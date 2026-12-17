import type { Metadata } from 'next';
import { Ban, Check, FlaskConical, KeyRound, MessageCircleHeart, ShieldAlert, ShieldCheck, Users } from 'lucide-react';
import { InfoBullets, InfoLinks, InfoList, InfoPage, InfoSection } from '@/components/info/info-page';

export const metadata: Metadata = {
  title: 'Ketentuan penggunaan — SAVORA',
  description: 'Aturan pakai SAVORA, pedoman Safe Space, dan penjelasan bahwa SAVORA masih prototipe.',
};

const green = 'bg-[#E3F6EC] text-[#1E7A4C]';
const red = 'bg-[#FDECEC] text-[#B42318]';

export default function KetentuanPage() {
  return (
    <InfoPage eyebrow="Ketentuan penggunaan" title="Aturan main di SAVORA" pose="welcome"
      lede="Aturannya sedikit dan sederhana, supaya SAVORA tetap aman dan nyaman untuk semua.">

      <InfoSection id="boleh" title="Yang boleh dan tidak boleh">
        <InfoList items={[
          { icon: Check, tone: green, title: 'Pakai akunmu sendiri', text: 'Akun dibuat sekolah khusus untukmu. Masuk hanya dengan akunmu.' },
          { icon: Ban, tone: red, title: 'Jangan pinjamkan akun', text: 'Jangan beri tahu PIN, kata sandi, kode aktivasi, atau kartu QR ke siapa pun, termasuk teman dekat. Kalau ada yang tahu, minta kode reset ke sekolah.' },
          { icon: Check, tone: green, title: 'Bersikap baik', text: 'Tulis dengan sopan, seperti kamu ingin diperlakukan.' },
          { icon: Ban, tone: red, title: 'Jangan menebak-nebak sistem', text: 'Jangan mencoba masuk ke akun orang lain atau membuka halaman yang bukan untukmu. Percobaan masuk yang terlalu sering akan ditahan sementara.' },
        ]} />
      </InfoSection>

      <InfoSection id="pedoman" title="Pedoman Safe Space" lede="Untuk siswa SMP dan SMA.">
        <InfoBullets items={[
          'Bercerita tanpa menyebut nama orang lain, nama sekolah, atau alamat.',
          'Tidak ada tuduhan terbuka, ejekan, atau ajakan menyakiti diri sendiri maupun orang lain.',
          'Tidak ada pesan langsung. Dukungan dipilih dari pilihan yang tersedia dan tidak dihitung.',
          'Setiap cerita dan tanggapan dibaca moderator manusia dulu sebelum tampil. Moderator boleh minta kamu memperbaiki atau menolak tulisan.',
          'Mau melaporkan sesuatu yang serius? Pakai menu Lapor, bukan Safe Space.',
        ]} />
      </InfoSection>

      <InfoSection id="akibat" title="Kalau aturan dilanggar">
        <InfoList items={[
          { icon: MessageCircleHeart, tone: 'bg-[#E6F0FD] text-[#1D57A5]', title: 'Tulisan tidak ditampilkan', text: 'Moderator bisa meminta perbaikan atau menolak cerita dan tanggapan.' },
          { icon: KeyRound, tone: 'bg-[#FFF4D6] text-[#A06A00]', title: 'Sekolah bisa ikut bertindak', text: 'Admin sekolah bisa mencabut kartu QR atau kode yang bocor, dan mengakhiri keanggotaan akun di sekolahnya.' },
        ]} />
      </InfoSection>

      <InfoSection id="prototipe" title="SAVORA masih prototipe">
        <InfoList items={[
          { icon: FlaskConical, tone: 'bg-[#F0EBFD] text-[#6B46C1]', title: 'Data fiktif', text: 'Semua akun, cerita, laporan, dan angka di demo ini fiktif. SAVORA dibuat untuk kompetisi dan tidak bermitra dengan sekolah atau lembaga resmi mana pun.' },
          { icon: ShieldAlert, tone: red, title: 'Bukan layanan darurat', text: 'Tidak ada petugas nyata yang menerima laporan. Kalau kamu dalam bahaya, cari orang dewasa yang kamu percaya atau hubungi layanan darurat setempat.' },
        ]} />
      </InfoSection>

      <InfoSection id="lanjut" title="Baca juga">
        <InfoLinks links={[
          { href: '/privasi', icon: ShieldCheck, title: 'Privasi', text: 'Data apa yang disimpan dan siapa yang bisa melihatnya' },
          { href: '/orang-tua', icon: Users, title: 'Info untuk orang tua', text: 'Izin, pendampingan, dan cara bertanya ke sekolah' },
        ]} />
      </InfoSection>
    </InfoPage>
  );
}
