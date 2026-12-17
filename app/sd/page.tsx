import Link from 'next/link';
import { ArrowRight, BookOpen, Calculator, HeartHandshake, ShieldCheck } from 'lucide-react';

export default function SdPage() {
  return (
    <main className="min-h-screen bg-[#F8FAFC] px-4 py-6 text-[#172B4D] sm:py-10">
      <div className="mx-auto max-w-5xl space-y-8">
        <nav aria-label="Navigasi utama" className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/beranda" className="inline-flex min-h-11 items-center gap-2 font-bold text-[#245EA8] focus-visible:outline-2 focus-visible:outline-offset-4"><ShieldCheck aria-hidden="true" /> SAVORA <span className="font-normal">· Beranda</span></Link>
          <Link href="/sd/bantuan" className="inline-flex min-h-11 items-center gap-2 font-semibold text-[#245EA8] underline focus-visible:outline-2 focus-visible:outline-offset-4"><HeartHandshake aria-hidden="true" size={20} /> Panduan bantuan</Link>
          <Link href="/sd/progres" className="inline-flex min-h-11 items-center gap-2 font-semibold text-[#245EA8] underline focus-visible:outline-2 focus-visible:outline-offset-4">XP dan tantangan (akun SD)</Link>
        </nav>

        <header className="rounded-3xl bg-[#EAF4FF] p-6 sm:p-10">
          <p className="font-bold text-[#245EA8]">RUANG BELAJAR SD</p>
          <h1 className="mt-3 text-3xl font-bold sm:text-5xl">Yuk, belajar bersama!</h1>
          <p className="mt-4 max-w-2xl text-lg">Pilih latihan kelas 6 yang ingin kamu coba. Belajar sedikit demi sedikit juga berarti.</p>
          <p className="mt-6 max-w-2xl rounded-2xl bg-white p-4">Latihan berjalan di perangkat ini. Tanpa akun, jawaban dan hasil tidak disimpan dan hilang saat halaman dimuat ulang. Dengan akun demo SD, kamu bisa menyimpan hasil sempurna untuk mendapat XP. Jangan masukkan data pribadi atau cerita nyata.</p>
        </header>

        <section aria-labelledby="pilih-latihan">
          <h2 id="pilih-latihan" className="text-2xl font-bold">Pilih latihan kelas 6</h2>
          <p className="mt-2">Baca materinya, lalu coba jawab pertanyaannya.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <article className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-white p-6">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F1EDFF] text-[#245EA8]"><BookOpen aria-hidden="true" /></span>
              <p className="mt-5 font-semibold text-[#52647A]">Keamanan digital · Kelas 6</p>
              <h3 className="mt-2 text-xl font-bold">Menjaga informasi pribadi</h3>
              <p className="mt-2 flex-1">Kenali informasi pribadi dan langkah aman saat memakai internet.</p>
              <Link href="/sd/belajar" className="mt-5 inline-flex min-h-11 items-center gap-2 self-start font-bold text-[#245EA8] underline focus-visible:outline-2 focus-visible:outline-offset-4">Mulai keamanan digital <ArrowRight aria-hidden="true" size={18} /></Link>
            </article>
            <article className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-white p-6">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#DDF5E8] text-[#245EA8]"><Calculator aria-hidden="true" /></span>
              <p className="mt-5 font-semibold text-[#52647A]">Matematika · Kelas 6</p>
              <h3 className="mt-2 text-xl font-bold">Pecahan dan persen</h3>
              <p className="mt-2 flex-1">Pelajari cara mengubah pecahan menjadi persen dan menggunakannya.</p>
              <Link href="/sd/belajar/matematika" className="mt-5 inline-flex min-h-11 items-center gap-2 self-start font-bold text-[#245EA8] underline focus-visible:outline-2 focus-visible:outline-offset-4">Mulai matematika <ArrowRight aria-hidden="true" size={18} /></Link>
            </article>
            <article className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-white p-6">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EAF4FF] text-[#245EA8]"><BookOpen aria-hidden="true" /></span>
              <p className="mt-5 font-semibold text-[#52647A]">Bahasa Indonesia · Kelas 6</p>
              <h3 className="mt-2 text-xl font-bold">Ide pokok paragraf</h3>
              <p className="mt-2 flex-1">Berlatih menemukan gagasan utama dan kalimat penjelas.</p>
              <Link href="/sd/belajar/bahasa-indonesia" className="mt-5 inline-flex min-h-11 items-center gap-2 self-start font-bold text-[#245EA8] underline focus-visible:outline-2 focus-visible:outline-offset-4">Mulai Bahasa Indonesia <ArrowRight aria-hidden="true" size={18} /></Link>
            </article>
            <article className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-white p-6">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FFE5A0] text-[#245EA8]"><HeartHandshake aria-hidden="true" /></span>
              <p className="mt-5 font-semibold text-[#52647A]">Pendidikan karakter · Kelas 6</p>
              <h3 className="mt-2 text-xl font-bold">Berteman dengan baik</h3>
              <p className="mt-2 flex-1">Belajar mengenali perundungan dan mencari bantuan dengan aman.</p>
              <Link href="/sd/belajar/pertemanan" className="mt-5 inline-flex min-h-11 items-center gap-2 self-start font-bold text-[#245EA8] underline focus-visible:outline-2 focus-visible:outline-offset-4">Mulai pertemanan <ArrowRight aria-hidden="true" size={18} /></Link>
            </article>
          </div>
        </section>
        <p className="text-sm text-[#52647A]">Butuh bantuan? Bicaralah dengan orang dewasa tepercaya atau lihat <Link href="/sd/bantuan" className="font-semibold text-[#245EA8] underline focus-visible:outline-2 focus-visible:outline-offset-4">panduan bantuan</Link>.</p>
      </div>
    </main>
  );
}
