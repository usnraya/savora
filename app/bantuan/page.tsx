import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowLeft, ArrowRightLeft, Ban, ChevronRight, Info, KeyRound, LifeBuoy, MessageCircleHeart, ShieldAlert, Users,
} from 'lucide-react';
import { Asha } from '@/components/landing/art';

export const metadata: Metadata = { title: 'Bantuan — SAVORA' };

const steps = [
  {
    icon: ShieldAlert, tone: 'bg-[#FDECEC] text-[#B42318]', title: 'Cari tempat yang aman',
    text: 'Kalau ada bahaya sekarang, menjauh ke tempat yang lebih aman jika bisa. Minta orang dewasa terdekat membantu atau hubungi layanan darurat setempat.',
  },
  {
    icon: MessageCircleHeart, tone: 'bg-[#E6F0FD] text-[#1D57A5]', title: 'Cerita ke orang dewasa yang kamu percaya',
    text: 'Misalnya orang tua, wali, guru, atau orang dewasa lain yang membuatmu merasa aman.',
  },
  {
    icon: Users, tone: 'bg-[#F0EBFD] text-[#6B46C1]', title: 'Belum dibantu? Coba orang lain',
    text: 'Kamu boleh cerita ke orang dewasa lain. Kamu tidak perlu mencari bukti atau menyelidiki sendiri.',
  },
  {
    icon: Ban, tone: 'bg-[#FFF4D6] text-[#A06A00]', title: 'Kalau terjadi di internet',
    text: 'Berhenti membalas. Kalau aman, pakai tombol blokir atau laporkan di aplikasi itu.',
  },
];

const accountHelp = [
  { href: '/aktivasi', icon: KeyRound, title: 'Aktifkan akun', text: 'Pakai kode dari sekolah' },
  { href: '/pulihkan', icon: LifeBuoy, title: 'Lupa akses', text: 'Nama pengguna, PIN, atau kata sandi' },
  { href: '/pindah', icon: ArrowRightLeft, title: 'Pindah sekolah', text: 'Hubungkan akun lamamu' },
];

// Where "Kembali" leads. A fixed list chosen by the link that opened this page; anything else means the website.
const origins = {
  app: { href: '/app', label: 'Kembali ke Aplikasi' },
  portal: { href: '/portal', label: 'Kembali ke Portal' },
  situs: { href: '/beranda', label: 'Kembali ke beranda' },
} as const;

export default async function BantuanPage({ searchParams }: { searchParams: Promise<{ dari?: string | string[] }> }) {
  const { dari } = await searchParams;
  const back = dari === 'app' || dari === 'portal' ? origins[dari] : origins.situs;
  return (
    <div className="min-h-dvh bg-[#EEF4FA] text-[#0F2342]">
      <main className="mx-auto max-w-3xl px-4 pb-12 pt-5 sm:px-6 sm:pt-8">
        <Link href={back.href} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#DCE5F0] bg-white px-4 text-sm font-semibold text-[#1D57A5] shadow-[0_2px_8px_rgba(15,35,66,0.05)] hover:border-[#B8C7D8] focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1D57A5]">
          <ArrowLeft size={16} aria-hidden="true" /> {back.label}
        </Link>

        <header className="mt-5 grid items-center gap-4 overflow-hidden rounded-[28px] bg-gradient-to-br from-[#DCEBFF] to-[#F3F8FF] p-6 sm:grid-cols-[1fr_150px] sm:p-8">
          <div>
            <p className="text-sm font-bold text-[#1D57A5]">Bantuan dan dukungan</p>
            <h1 className="mt-2 font-[Poppins] text-[28px] font-bold leading-tight sm:text-[32px]">Kamu tidak harus menghadapi ini sendirian.</h1>
            <p className="mt-3 text-[15.5px] leading-7 text-[#3D4F66]">Kalau kamu merasa tidak aman, kamu boleh minta bantuan. Apa yang terjadi bukan salahmu.</p>
          </div>
          <svg viewBox="0 0 200 220" className="mx-auto hidden w-[150px] sm:block" aria-hidden="true"><Asha pose="support" /></svg>
        </header>

        <section className="mt-6 rounded-[24px] border border-[#E2EBF4] bg-white p-5 shadow-[0_16px_40px_rgba(15,35,66,0.06)] sm:p-7" aria-labelledby="langkah">
          <h2 id="langkah" className="font-[Poppins] text-xl font-bold">Langkah yang bisa kamu ambil</h2>
          <ol className="mt-4 grid gap-3">
            {steps.map(({ icon: Icon, tone, title, text }, i) => (
              <li key={title} className="flex gap-4 rounded-2xl border border-[#EDF2F7] p-4">
                <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${tone}`}><Icon size={22} aria-hidden="true" /></span>
                <div>
                  <h3 className="font-bold leading-snug"><span className="sr-only">Langkah {i + 1}: </span>{title}</h3>
                  <p className="mt-1 text-[14.5px] leading-6 text-[#4B5D73]">{text}</p>
                </div>
              </li>
            ))}
          </ol>

          <figure className="mt-5 rounded-2xl bg-[#F3F7FC] p-4 sm:p-5">
            <figcaption className="text-sm font-bold text-[#1D57A5]">Bingung mau mulai cerita dari mana? Coba bilang:</figcaption>
            <blockquote className="mt-2 text-[15.5px] font-semibold leading-7">“Aku mau cerita sesuatu yang bikin aku nggak nyaman. Boleh minta waktunya sebentar?”</blockquote>
          </figure>
        </section>

        <section className="mt-6" aria-labelledby="akun">
          <h2 id="akun" className="font-[Poppins] text-lg font-bold">Masalah akun?</h2>
          <ul className="mt-3 grid gap-3">
            {accountHelp.map(({ href, icon: Icon, title, text }) => (
              <li key={href}>
                <Link href={href} className="flex h-full items-center gap-3 rounded-2xl border border-[#E2EBF4] bg-white p-4 hover:border-[#B8C7D8] focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1D57A5]">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#E6F0FD] text-[#1D57A5]"><Icon size={19} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{title}</span>
                    <span className="block text-[13.5px] leading-5 text-[#6B7785]">{text}</span>
                  </span>
                  <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-[#94A3B8]" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <aside className="mt-6 flex gap-3 rounded-2xl border border-[#CFE1F7] bg-[#EDF5FF] p-4 text-[#24466F]" aria-label="Batasan prototipe">
          <Info size={19} aria-hidden="true" className="mt-0.5 shrink-0" />
          <p className="text-[14.5px] leading-6"><strong>Tentang prototipe ini.</strong> SAVORA belum menerima laporan dan bukan layanan darurat. Jangan masukkan informasi pribadi atau cerita kejadian nyata ke aplikasi ini.</p>
        </aside>
      </main>
    </div>
  );
}
