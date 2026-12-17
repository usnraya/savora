import Link from 'next/link';
import Quiz from './quiz';

export default function BelajarPage() {
  return (
    <main className="min-h-screen bg-[#F8FAFC] px-4 py-8 text-[#172B4D] sm:py-12">
      <div className="mx-auto max-w-3xl space-y-8">
        <Link href="/beranda" className="inline-flex min-h-11 items-center font-semibold text-[#1e5be0] underline focus-visible:outline-2 focus-visible:outline-offset-4">Kembali ke beranda</Link>
        <header className="rounded-3xl bg-[#EAF4FF] p-6 sm:p-8">
          <p className="font-bold text-[#1e5be0]">Belajar · Kelas 6 SD</p>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Menjaga informasi pribadi</h1>
          <p className="mt-4 text-lg">Kenali informasi pribadi dan pilih langkah aman saat memakai internet.</p>
          <p className="mt-4 rounded-xl bg-white p-4">Latihan berjalan di perangkat ini. Tanpa akun, jawaban dan hasil tidak disimpan dan hilang saat halaman dimuat ulang. Dengan akun demo SD, kamu bisa menyimpan hasil sempurna untuk mendapat XP. Jangan masukkan data pribadi atau cerita nyata.</p>
        </header>
        <section aria-labelledby="materi" className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
          <h2 id="materi" className="text-2xl font-bold">Apa yang perlu dijaga?</h2>
          <p className="mt-4">Informasi pribadi adalah hal yang dapat membantu orang mengenal atau menemukanmu, seperti nama lengkap, alamat rumah, nomor telepon, dan kata sandi.</p>
          <ul className="mt-4 list-disc space-y-2 pl-6">
            <li>Jangan membagikan kata sandi, bahkan kepada teman.</li>
            <li>Jika orang di internet meminta informasi pribadi, jangan berikan. Kamu boleh berhenti membalas.</li>
            <li>Ceritakan kepada orang dewasa tepercaya, seperti orang tua, wali, atau guru, jika kamu bingung atau merasa tidak nyaman.</li>
          </ul>
          <p className="mt-4">Contoh fiktif: seseorang dalam permainan meminta alamat rumah Rani. Rani tidak memberikannya dan bertanya kepada guru yang ia percaya.</p>
        </section>
        <Quiz />
        <div className="flex flex-wrap gap-x-6">
          <Link href="/sd/belajar/matematika" className="inline-flex min-h-11 items-center font-semibold text-[#1e5be0] underline focus-visible:outline-2 focus-visible:outline-offset-4">Coba latihan matematika</Link>
          <Link href="/sd/bantuan" className="inline-flex min-h-11 items-center font-semibold text-[#1e5be0] underline focus-visible:outline-2 focus-visible:outline-offset-4">Butuh bantuan? Lihat panduan</Link>
        </div>
      </div>
    </main>
  );
}
