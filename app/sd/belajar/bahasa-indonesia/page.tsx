import Link from 'next/link';
import Quiz from './quiz';

export default function BahasaIndonesiaPage() {
  return (
    <main className="min-h-screen bg-[#F8FAFC] px-4 py-8 text-[#172B4D] sm:py-12">
      <div className="mx-auto max-w-3xl space-y-8">
        <Link href="/sd/belajar" className="inline-flex min-h-11 items-center font-semibold text-[#1e5be0] underline focus-visible:outline-2 focus-visible:outline-offset-4">Kembali ke belajar</Link>
        <header className="rounded-3xl bg-[#EAF4FF] p-6 sm:p-8">
          <p className="font-bold text-[#1e5be0]">Bahasa Indonesia · Kelas 6 SD</p>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Ide pokok paragraf</h1>
          <p className="mt-4 text-lg">Belajar menemukan gagasan utama dan informasi pendukung dalam paragraf.</p>
          <p className="mt-4 rounded-xl bg-white p-4">Latihan berjalan di perangkat ini. Tanpa akun, jawaban dan hasil tidak disimpan dan hilang saat halaman dimuat ulang. Dengan akun demo SD, kamu bisa menyimpan hasil sempurna untuk mendapat XP. Materi ini hanya membahas ide pokok, bukan seluruh pelajaran Bahasa Indonesia kelas 6.</p>
        </header>
        <section aria-labelledby="materi" className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
          <h2 id="materi" className="text-2xl font-bold">Menemukan ide pokok</h2>
          <p className="mt-4">Ide pokok adalah gagasan utama yang dibahas dalam paragraf. Kalimat penjelas memberi rincian atau contoh untuk mendukungnya.</p>
          <p className="mt-4">Bacalah seluruh paragraf, tentukan hal yang paling banyak dibahas, lalu ringkaslah dengan bahasamu sendiri. Ide pokok dapat berada di awal, akhir, atau tersirat dalam paragraf.</p>
          <h3 className="mt-6 text-xl font-bold">Contoh</h3>
          <p className="mt-4">Perpustakaan sekolah menjadi tempat yang nyaman untuk membaca. Raknya tertata rapi dan ruangannya terang. Siswa dapat memilih buku cerita maupun buku pengetahuan.</p>
          <p className="mt-4">Ide pokoknya adalah perpustakaan sekolah nyaman untuk membaca. Susunan rak, ruang yang terang, dan pilihan buku menjadi rincian pendukung.</p>
        </section>
        <Quiz />
      </div>
    </main>
  );
}
