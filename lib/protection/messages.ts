export const failureMessages = {
  tolak: "Akunmu tidak memiliki akses ke bagian ini.",
  demo: "Mode demonstrasi belum aktif untuk akun ini.",
  "tidak-valid": "Isian belum sesuai. Periksa kembali lalu coba lagi.",
  status: "Perubahan status itu tidak diperbolehkan dari status saat ini.",
  alasan: "Alasan internal minimal 5 karakter wajib diisi untuk langkah ini.",
  penjelasan: "Penjelasan untuk pelajar wajib diisi.",
  konfirmasi: "Centang konfirmasi untuk menyertakan ceritamu pada laporan.",
  sekolah: "Kasus ini tidak dapat dialihkan ke sekolah.",
  petugas: "Petugas tersebut tidak memenuhi syarat untuk kasus ini.",
  jalur: "Tetapkan jalur kasus terlebih dahulu sebelum menugaskan petugas.",
  "sudah-ada": "Tindakan ini sudah pernah dilakukan.",
  gagal: "Permintaan tidak berhasil. Coba lagi nanti.",
  "nama-format": "Nama harus 3–16 huruf atau angka (boleh spasi), dan paling banyak 3 angka.",
  "nama-dipakai": "Nama itu sudah dipakai teman lain. Coba nama lain.",
  "nama-ditolak": "Nama itu tidak boleh dipakai. Pilih nama yang sopan, bukan kontak atau media sosial.",
  kasar: "Ada kata yang kasar atau bisa menyakiti orang lain. Ganti dengan kata yang lebih baik, ya.",
  kontak: "Jangan tulis nomor HP, akun media sosial, tautan, atau ajakan chat pribadi. Hapus dulu, lalu kirim lagi.",
  "bk-terbuka": "Kamu masih punya permintaan BK yang belum selesai. Tunggu jadwalnya, atau batalkan dulu.",
  "bk-belum-ada": "Sekolahmu belum punya guru BK di SAVORA. Untuk hal yang mendesak, pakai Lapor atau Bantuan.",
  "belum-terhubung": "Hubungkan sekolahmu dulu untuk memakai fitur ini.",
  "batas-tanding": "Kamu sudah bertanding 10 kali hari ini. Istirahat dulu, besok bisa tanding lagi.",
  "tanding-ditutup": "Pertandingan itu sudah selesai atau dibatalkan.",
} as const;

export const successMessages = {
  terkirim: "Terkirim. Ini sistem demonstrasi; belum ada petugas nyata yang menerimanya.",
  tersimpan: "Perubahan tersimpan.",
  dukungan: "Dukunganmu terkirim. Penulis akan tahu ada yang peduli, tanpa namamu.",
  "cerita-terkirim": "Ceritamu terkirim. Moderator membacanya dulu sebelum terbit; statusnya ada di Ceritaku.",
  "tanggapan-terkirim": "Tanggapanmu terkirim dan akan terbit setelah dibaca moderator.",
  "pertanyaan-terkirim": "Pertanyaanmu terkirim. Setelah dibaca moderator, teman-teman bisa menjawabnya.",
  "jawaban-terkirim": "Jawabanmu terkirim dan akan terbit setelah dibaca moderator. Terima kasih sudah membantu!",
  terbaik: "Jawaban itu sekarang ditandai paling membantu. Penjawabnya akan mendapat kabar.",
  "terbaik-dihapus": "Tanda jawaban terbaik sudah dihapus.",
  "tugas-selesai": "Tugas ditandai selesai. Hebat!",
  "tugas-dibuka": "Tanda selesai dihapus.",
  "bk-terkirim": "Permintaanmu terkirim ke guru BK. Jadwalnya akan muncul di sini.",
  "bk-dibatalkan": "Permintaan BK dibatalkan.",
  "tanding-menang": "Kamu menang! Poin rankmu bertambah.",
  "tanding-kalah": "Belum menang kali ini. Lihat hasilnya di bawah, lalu coba lagi.",
  "tanding-seri": "Seri! Skor kalian sama, jadi poin tidak berubah.",
  "tanding-menunggu": "Jawabanmu tersimpan. Hasil dan poin muncul setelah lawan selesai menjawab.",
} as const;

export type Reason = keyof typeof failureMessages;

// Error text from the database is matched, never shown.
const byMessage: Record<string, Reason> = {
  "Demo mode required": "demo",
  "Invalid status transition": "status",
  "Closure reason required": "alasan",
  "Reason required": "alasan",
  "Invalid risk assessment": "alasan",
  "Revision explanation required": "penjelasan",
  "Story transfer requires explicit confirmation": "konfirmasi",
  "School route not permitted": "sekolah",
  "Officer not eligible": "petugas",
  "Intake review required": "jalur",
  "Referral already exists": "sudah-ada",
  "Name taken": "nama-dipakai",
  "Name not allowed": "nama-ditolak",
  "Invalid name": "nama-format",
  "Daily duel limit": "batas-tanding",
  "Duel closed": "tanding-ditutup",
};

export function reasonFrom(code: string | undefined, message: string | undefined): Reason {
  const known = message ? byMessage[message] : undefined;
  if (known) return known;
  if (code === "42501") return "tolak";
  if (code === "22023") return "tidak-valid";
  if (code === "23505") return "sudah-ada";
  return "gagal";
}

export function messageFor(reason: Reason): string {
  return failureMessages[reason];
}

export function flashFor(key: string | undefined): { tone: "ok" | "error"; text: string } | null {
  if (!key) return null;
  if (Object.hasOwn(successMessages, key)) return { tone: "ok", text: successMessages[key as keyof typeof successMessages] };
  if (Object.hasOwn(failureMessages, key)) return { tone: "error", text: failureMessages[key as Reason] };
  return null;
}
