import type { Metadata } from 'next';
import {
  BookOpen, ClipboardCheck, HeartHandshake, KeyRound, ListChecks, MessageCircleHeart, School, ShieldCheck, Smartphone,
} from 'lucide-react';
import { InfoBullets, InfoLinks, InfoList, InfoPage, InfoSection } from '@/components/info/info-page';

export const metadata: Metadata = {
  title: 'Untuk orang tua — SAVORA',
  description: 'Penjelasan singkat untuk orang tua dan wali: cara akun dibuat, izin, pendampingan anak SD, dan data yang disimpan.',
};

const blue = 'bg-[#E6F0FD] text-[#1D57A5]';
const yellow = 'bg-[#FFF4D6] text-[#A06A00]';
const purple = 'bg-[#F0EBFD] text-[#6B46C1]';
const green = 'bg-[#E3F6EC] text-[#1E7A4C]';

export default function OrangTuaPage() {
  return (
    <InfoPage eyebrow="Untuk orang tua dan wali" title="Yang perlu Bapak/Ibu ketahui" pose="support"
      lede="SAVORA adalah ruang belajar dan perlindungan untuk siswa. Halaman ini menjelaskan cara kerjanya secara singkat.">

      <InfoSection id="cara-kerja" title="Cara akun dibuat">
        <InfoList items={[
          { icon: School, tone: yellow, title: 'Akun dibuat oleh sekolah', text: 'Anak tidak bisa mendaftar sendiri. Sekolah membuat akun, menentukan kelas dan jenjang, lalu memberi kode aktivasi.' },
          { icon: ClipboardCheck, tone: green, title: 'Izin dicatat sekolah', text: 'Akun baru bisa diaktifkan setelah sekolah mencatat izin pemakaian data siswa. Kalau anak SMP/SMA ingin memakai akun Google pribadi, sekolah perlu mengizinkan dan mencatat izin orang tua secara terpisah.' },
          { icon: KeyRound, tone: blue, title: 'Kode hanya sekali pakai', text: 'Kode aktivasi berlaku untuk satu akun dan satu kali. Simpan kode dengan aman sampai dipakai.' },
        ]} />
      </InfoSection>

      <InfoSection id="sd" title="Mendampingi anak SD">
        <InfoList items={[
          { icon: HeartHandshake, tone: purple, title: 'Aktivasi bersama', text: 'Saat aktivasi, Bapak/Ibu menemani anak dan mencentang pernyataan sebagai pendamping.' },
          { icon: Smartphone, tone: blue, title: 'HP keluarga didaftarkan', text: 'PIN anak hanya berlaku di HP atau laptop yang didaftarkan. Untuk perangkat baru, minta kode HP baru ke sekolah.' },
          { icon: KeyRound, tone: yellow, title: 'PIN 6 angka', text: 'Bantu anak memilih PIN yang mudah diingat tapi tidak mudah ditebak. Kalau lupa, minta kode reset ke wali kelas.' },
        ]} />
      </InfoSection>

      <InfoSection id="isi" title="Apa yang dilakukan anak di SAVORA">
        <InfoList items={[
          { icon: BookOpen, tone: green, title: 'Belajar', text: 'Latihan dan materi sesuai jenjang, dengan XP dan level pribadi. Ada Rank kelas dari XP belajar (kota, provinsi, nasional) yang hanya menampilkan nama samaran dan bisa disembunyikan.' },
          { icon: MessageCircleHeart, tone: purple, title: 'Safe Space (SMP dan SMA)', text: 'Tempat bercerita dengan nama samaran. Semua tulisan diperiksa moderator manusia dulu. Tidak ada pesan langsung antar-pengguna.' },
          { icon: ShieldCheck, tone: blue, title: 'Panduan bantuan dan Lapor', text: 'Panduan meminta bantuan ke orang dewasa tepercaya, dan formulir laporan rahasia. Di prototipe ini laporan belum diterima petugas nyata.' },
        ]} />
      </InfoSection>

      <InfoSection id="tips" title="Tips mendampingi">
        <InfoBullets items={[
          'Ajak anak menyimpan PIN atau kata sandi sendiri, dan jangan meminjamkannya ke teman.',
          'Ingatkan anak untuk tidak menulis nama asli, nama sekolah, atau alamat di cerita.',
          'Kalau anak bercerita tentang hal yang membuatnya tidak aman, dengarkan dulu dengan tenang. Hal itu bukan salahnya.',
          'Kalau ada bahaya sekarang, jangan menunggu aplikasi: hubungi layanan darurat setempat.',
        ]} />
      </InfoSection>

      <InfoSection id="tanya" title="Punya pertanyaan?" lede="Hubungi wali kelas atau admin sekolah anak. Merekalah yang mengelola akun, kode, dan izin.">
        <InfoLinks links={[
          { href: '/persiapan', icon: ListChecks, title: 'Yang perlu disiapkan', text: 'Daftar sebelum aktivasi, per jenjang' },
          { href: '/privasi', icon: ShieldCheck, title: 'Privasi', text: 'Data apa yang disimpan dan siapa yang bisa melihatnya' },
        ]} />
      </InfoSection>
    </InfoPage>
  );
}
