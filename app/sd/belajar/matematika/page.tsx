import Link from 'next/link';
import Quiz from './quiz';

export default function MatematikaPage() {
  return (
    <main className="min-h-screen bg-[#F8FAFC] px-4 py-8 text-[#172B4D] sm:py-12">
      <div className="mx-auto max-w-3xl space-y-8">
        <Link href="/sd/belajar" className="inline-flex min-h-11 items-center font-semibold text-[#1e5be0] underline focus-visible:outline-2 focus-visible:outline-offset-4">Kembali ke belajar</Link>
        <header className="rounded-3xl bg-[#EAF4FF] p-6 sm:p-8">
          <p className="font-bold text-[#1e5be0]">Matematika · Kelas 6 SD</p>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Pecahan dan persen</h1>
          <p className="mt-4 text-lg">Pelajari cara mengubah pecahan menjadi persen dan menggunakannya.</p>
          <p className="mt-4 rounded-xl bg-white p-4">Latihan berjalan di perangkat ini. Tanpa akun, jawaban dan hasil tidak disimpan dan hilang saat halaman dimuat ulang. Dengan akun demo SD, kamu bisa menyimpan hasil sempurna untuk mendapat XP. Jangan masukkan data pribadi atau cerita nyata.</p>
        </header>
        <section aria-labelledby="materi" className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
          <h2 id="materi" className="text-2xl font-bold">Mengenal persen</h2>
          <p className="mt-4">Persen berarti per seratus. Contohnya, 25% sama dengan 25/100 atau 1/4.</p>
          <p className="mt-4">Untuk mengubah pecahan menjadi persen, bagi pembilang dengan penyebut, lalu kalikan 100%. Contoh: 3/4 = 3 ÷ 4 × 100% = 75%.</p>
          <p className="mt-4">Untuk mencari persen dari suatu jumlah, kalikan jumlah tersebut dengan pecahan persennya. Contoh: 25% dari 20 = 25/100 × 20 = 5.</p>
        </section>
        <Quiz />
      </div>
    </main>
  );
}
