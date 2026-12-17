import Link from 'next/link';
import Quiz from './quiz';

export default function PertemananPage() {
  return (
    <main className="min-h-screen bg-[#F8FAFC] px-4 py-8 text-[#172B4D] sm:py-12">
      <div className="mx-auto max-w-3xl space-y-8">
        <Link href="/sd/belajar" className="inline-flex min-h-11 items-center font-semibold text-[#245EA8] underline focus-visible:outline-2 focus-visible:outline-offset-4">Kembali ke belajar</Link>
        <header className="rounded-3xl bg-[#EAF4FF] p-6 sm:p-8">
          <p className="font-bold text-[#245EA8]">Pertemanan · Kelas 6 SD</p>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Berteman tanpa perundungan</h1>
          <p className="mt-4 text-lg">Kenali perundungan dan cara membantu dengan aman.</p>
          <p className="mt-4 rounded-xl bg-white p-4">Latihan berjalan di perangkat ini. Tanpa akun, jawaban dan hasil tidak disimpan dan hilang saat halaman dimuat ulang. Dengan akun demo SD, kamu bisa menyimpan hasil sempurna untuk mendapat XP. Tidak perlu memasukkan data pribadi atau cerita nyata.</p>
        </header>
        <section aria-labelledby="materi" className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
          <h2 id="materi" className="text-2xl font-bold">Kenali dan bertindak aman</h2>
          <p>Perundungan adalah tindakan menyakiti atau merendahkan yang biasanya berulang, ketika orang yang mengalaminya sulit membela diri. Bentuknya bisa berupa ejekan, pengucilan, menyakiti tubuh, atau pesan yang menyakitkan di internet. Perselisihan biasa tidak selalu merupakan perundungan, tetapi tetap perlu ditangani dengan baik.</p>
          <p>Jika mengalaminya, itu bukan salahmu. Menjauhlah jika aman dan ceritakan kepada orang dewasa tepercaya, seperti guru atau anggota keluarga. Jika orang pertama belum membantu, cari orang dewasa tepercaya lainnya.</p>
          <p>Jika melihatnya, jangan ikut mengejek atau menyebarkan pesan. Temani teman yang terdampak jika aman, lalu minta bantuan orang dewasa. Jangan membalas dengan kekerasan atau menghadapi pelaku sendirian.</p>
          <p>Jika ada bahaya langsung, segera menjauh ke tempat aman dan minta bantuan orang dewasa di dekatmu. Kamu tidak harus menyelesaikannya sendirian.</p>
        </section>
        <Quiz />
      </div>
    </main>
  );
}
