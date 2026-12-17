import Link from 'next/link';
import { HeartHandshake, House, ShieldCheck } from 'lucide-react';

export default function BantuanAnak() {
  return (
    <main className="min-h-screen bg-[#F8FAFC] px-4 py-8 text-[#172B4D] sm:py-12">
      <div className="mx-auto max-w-3xl space-y-6">
        <Link href="/sd" className="inline-flex min-h-11 items-center gap-2 font-semibold text-[#1e5be0] underline focus-visible:outline-2 focus-visible:outline-offset-4"><House aria-hidden="true" size={20} /> Kembali ke belajar</Link>
        <header className="rounded-3xl bg-[#EAF4FF] p-6 sm:p-8">
          <ShieldCheck aria-hidden="true" className="text-[#1e5be0]" size={36} />
          <p className="mt-4 font-bold text-[#1e5be0]">Bantuan untukmu</p>
          <h1 className="mt-2 text-3xl font-bold leading-tight sm:text-4xl">Kamu boleh meminta bantuan.</h1>
          <p className="mt-4 leading-7">Kalau kamu takut, bingung, atau merasa tidak aman, kamu tidak harus menghadapinya sendiri.</p>
        </header>
        <section aria-labelledby="langkah" className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
          <h2 id="langkah" className="text-xl font-bold">Apa yang bisa kamu lakukan?</h2>
          <ol className="mt-4 list-decimal space-y-4 pl-6 leading-7">
            <li>Jika ada bahaya sekarang, pergi ke tempat yang aman jika bisa. Segera minta bantuan orang dewasa atau layanan darurat setempat.</li>
            <li>Ceritakan kepada orang dewasa yang kamu percaya, seperti orang tua, wali, guru, atau orang dewasa lain yang membuatmu merasa aman.</li>
            <li>Jika orang pertama tidak membantu, kamu boleh bercerita kepada orang dewasa tepercaya lainnya. Ini bukan kesalahanmu.</li>
          </ol>
        </section>
        <aside className="rounded-2xl bg-[#F1EDFF] p-6" aria-label="Tentang aplikasi ini">
          <HeartHandshake aria-hidden="true" className="text-[#6555A9]" size={28} />
          <h2 className="mt-3 text-lg font-bold">Aplikasi ini belum bisa menerima cerita atau laporan.</h2>
          <p className="mt-2 leading-7">Jangan menulis nama, alamat, nomor telepon, atau kejadian nyata di sini. Aplikasi ini bukan layanan darurat.</p>
          <Link href="/bantuan" className="mt-3 inline-flex min-h-11 items-center font-semibold text-[#1e5be0] underline focus-visible:outline-2 focus-visible:outline-offset-4">Lihat panduan bantuan lainnya</Link>
        </aside>
      </div>
    </main>
  );
}
