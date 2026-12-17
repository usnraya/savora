// SMP (grade 7-9) lessons. Answer indexes must match private.smp_quizzes (checked in tests).
// Four options (A–D); the server accepts answer indexes 0–3 for SMP and SMA (migration 34).
export type Question = { question: string; options: [string, string, string, string]; correct: 0 | 1 | 2 | 3; explanation: string };
export type Lesson = { id: SmpQuizId; title: string; subject: string; summary: string; material: string[]; questions: Question[] };

export type SmpQuizId = 'smp-matematika' | 'smp-bahasa-indonesia' | 'smp-ipa' | 'smp-bahasa-inggris' | 'smp-keamanan-digital' | 'smp-empati';

export const smpLessons: Lesson[] = [
  {
    id: 'smp-matematika', title: 'Persamaan linear satu variabel', subject: 'Matematika', summary: 'Mencari nilai x dengan menjaga kedua ruas tetap seimbang.',
    material: [
      'Persamaan linear satu variabel (PLSV) adalah kalimat matematika dengan tanda sama dengan yang memuat satu variabel berpangkat satu, misalnya 2x + 3 = 11.',
      'Menyelesaikannya berarti mencari nilai x yang membuat persamaan benar. Lakukan operasi yang sama pada kedua ruas supaya persamaan tetap seimbang.',
      'Contoh: 2x + 3 = 11. Kurangi 3 di kedua ruas, sehingga 2x = 8. Bagi kedua ruas dengan 2, sehingga x = 4. Cek: 2(4) + 3 = 11, benar.',
    ],
    questions: [
      { question: 'Berapa nilai x pada x + 7 = 15?', options: ['6', '8', '15', '22'], correct: 1, explanation: 'Kurangi 7 di kedua ruas: x = 15 − 7 = 8. Cek: 8 + 7 = 15.' },
      { question: 'Penyelesaian 3x = 18 adalah ...', options: ['x = 3', 'x = 15', 'x = 54', 'x = 6'], correct: 3, explanation: 'Bagi kedua ruas dengan 3: x = 18 ÷ 3 = 6. Cek: 3 × 6 = 18.' },
      { question: 'Jika 2x − 5 = 9, maka x = ...', options: ['2', '4', '7', '14'], correct: 2, explanation: 'Tambah 5 di kedua ruas: 2x = 14. Bagi dengan 2: x = 7. Cek: 2(7) − 5 = 9.' },
      { question: 'Pada langkah 2x + 3 − 3 = 11 − 3, mengapa kedua ruas dikurangi 3?', options: ['Agar persamaan tetap seimbang', 'Agar angkanya lebih besar', 'Agar variabelnya hilang', 'Agar hasilnya selalu genap'], correct: 0, explanation: 'Operasi yang sama di kedua ruas menjaga timbangan tetap seimbang, jadi nilai x tidak berubah.' },
    ],
  },
  {
    id: 'smp-bahasa-indonesia', title: 'Kalimat efektif dan teks berita', subject: 'Bahasa Indonesia', summary: 'Kalimat hemat dan jelas, serta unsur ADiKSiMBa.',
    material: [
      'Kalimat efektif menyampaikan maksud dengan tepat, jelas, dan hemat kata. Hindari kata bermakna sama yang dipakai berdampingan (pleonasme), misalnya "agar supaya", "naik ke atas", atau "para siswa-siswa".',
      'Teks berita yang lengkap menjawab enam pertanyaan ADiKSiMBa: Apa, Di mana, Kapan, Siapa, Mengapa, dan Bagaimana.',
    ],
    questions: [
      { question: 'Manakah kalimat yang paling efektif?', options: ['Para siswa-siswa sedang belajar di kelas.', 'Siswa sedang belajar di kelas.', 'Para siswa-siswa sedang belajar di dalam kelas.', 'Siswa-siswa para pelajar sedang belajar di kelas.'], correct: 1, explanation: '"Siswa sedang belajar di kelas." hemat kata dan jelas. "Para" dan pengulangan "siswa-siswa" sama-sama bermakna jamak, jadi tidak perlu dipakai bersamaan.' },
      { question: '"Kami berlatih setiap sore agar supaya menang lomba." Kata yang membuat kalimat ini tidak efektif adalah ...', options: ['berlatih', 'setiap sore', 'agar supaya', 'menang lomba'], correct: 2, explanation: '"Agar" dan "supaya" bermakna sama (pleonasme). Cukup pakai salah satunya.' },
      { question: '"Lomba kebersihan digelar pada Senin, 14 Desember 2026." Bagian tanggal itu menjawab pertanyaan ...', options: ['Apa (What)', 'Di mana (Where)', 'Mengapa (Why)', 'Kapan (When)'], correct: 3, explanation: 'Hari dan tanggal menunjukkan waktu kejadian, jadi menjawab pertanyaan Kapan.' },
      { question: '"Kelas 8B berhasil meraih juara pertama." Bagian "Kelas 8B" termasuk unsur ...', options: ['Siapa (Who)', 'Bagaimana (How)', 'Di mana (Where)', 'Apa (What)'], correct: 0, explanation: 'Kelas 8B adalah pihak yang diberitakan, jadi termasuk unsur Siapa.' },
    ],
  },
  {
    id: 'smp-ipa', title: 'Energi dan perubahannya', subject: 'IPA', summary: 'Energi berubah bentuk, jumlahnya tetap.',
    material: [
      'Energi tidak dapat diciptakan atau dimusnahkan, hanya berubah bentuk (hukum kekekalan energi). Lampu mengubah energi listrik menjadi cahaya dan panas; kipas angin mengubah energi listrik menjadi gerak.',
      'Energi potensial dimiliki benda karena kedudukannya, misalnya buku di rak. Energi kinetik dimiliki benda yang bergerak. Buku yang jatuh mengubah energi potensial menjadi kinetik.',
    ],
    questions: [
      { question: 'Pernyataan yang benar tentang hukum kekekalan energi adalah ...', options: ['Energi dapat hilang sepenuhnya', 'Energi berubah bentuk tetapi jumlahnya tetap', 'Energi bisa dibuat dari ketiadaan', 'Energi hanya ada pada benda bergerak'], correct: 1, explanation: 'Energi tidak dapat diciptakan atau dimusnahkan, hanya berubah bentuk.' },
      { question: 'Kipas angin menyala setelah steker dicolokkan. Perubahan energinya adalah ...', options: ['Gerak menjadi listrik', 'Cahaya menjadi panas', 'Listrik menjadi gerak', 'Panas menjadi bunyi'], correct: 2, explanation: 'Energi yang masuk adalah listrik, lalu baling-baling berputar. Jadi listrik berubah menjadi gerak.' },
      { question: 'Buku diam di atas rak setinggi 2 meter. Energi yang dimiliki buku itu adalah ...', options: ['Energi kinetik', 'Energi bunyi', 'Energi cahaya', 'Energi potensial'], correct: 3, explanation: 'Buku diam, tetapi berada di tempat tinggi. Kedudukan itu menyimpan energi potensial.' },
      { question: 'Buku terjatuh dari rak ke lantai. Perubahan energinya adalah ...', options: ['Kinetik menjadi potensial', 'Potensial menjadi kinetik', 'Listrik menjadi gerak', 'Cahaya menjadi panas'], correct: 1, explanation: 'Saat jatuh, ketinggian buku berkurang dan buku bergerak makin cepat. Energi potensial berubah menjadi kinetik.' },
    ],
  },
  {
    id: 'smp-bahasa-inggris', title: 'Tenses dan subject-verb agreement', subject: 'Bahasa Inggris', summary: 'Past, present, future, dan kata kerja yang cocok.',
    material: [
      'Tenses menunjukkan waktu kejadian. Simple past (S + Verb-2) untuk kejadian yang sudah selesai, simple present (S + Verb-1 s/es) untuk kebiasaan, dan simple future (S + will + Verb-1) untuk rencana.',
      'Subject-verb agreement: pada simple present, subjek he, she, it memakai kata kerja +s/es ("She walks"), sedangkan I, you, we, they memakai bentuk dasar ("They walk").',
    ],
    questions: [
      { question: 'She ___ to school every morning.', options: ['walk', 'walking', 'walks', 'walked'], correct: 2, explanation: '"Every morning" menunjukkan kebiasaan dan subjeknya she, jadi kata kerjanya walk + s: walks.' },
      { question: 'Rani ___ English yesterday.', options: ['study', 'studies', 'will study', 'studied'], correct: 3, explanation: '"Yesterday" menunjukkan masa lalu, jadi pakai Verb-2: studied.' },
      { question: 'They ___ the museum tomorrow.', options: ['visit', 'will visit', 'visited', 'visits'], correct: 1, explanation: '"Tomorrow" menunjukkan rencana, jadi pakai will + Verb-1: will visit.' },
      { question: 'They ___ football every Sunday.', options: ['play', 'plays', 'played', 'playing'], correct: 0, explanation: 'Subjek they memakai kata kerja bentuk dasar pada simple present: play.' },
    ],
  },
  {
    id: 'smp-keamanan-digital', title: 'Keamanan digital dan anti-hoaks', subject: 'Keamanan digital', summary: 'Jejak digital, cek kabar, dan jaga privasi.',
    material: [
      'Jejak digital adalah semua data yang kamu tinggalkan saat memakai internet: unggahan, komentar, dan lokasi. Jejak itu bisa bertahan lama dan dilihat orang lain, jadi pikir dulu sebelum mengunggah.',
      'Tanda hoaks: huruf kapital berlebihan, desakan untuk segera menyebarkan, dan tanpa sumber atau tanggal. Cek sumber, tanggal, dan media tepercaya sebelum membagikan.',
      'Jaga privasi: jangan membagikan alamat, nomor telepon, lokasi, atau kata sandi. Jika ada yang meminta foto pribadi, jangan kirim, simpan bukti, blokir dan laporkan, lalu ceritakan kepada orang dewasa tepercaya.',
    ],
    questions: [
      { question: 'Apa yang dimaksud dengan jejak digital?', options: ['Pesan yang sudah dihapus pasti hilang selamanya', 'Hanya kata sandi yang kamu simpan', 'Semua data yang kamu tinggalkan saat memakai internet', 'Tidak ada, karena internet selalu lupa'], correct: 2, explanation: 'Unggahan, komentar, tanda suka, dan lokasi meninggalkan jejak yang bisa bertahan lama.' },
      { question: '"PENTING!!! Besok semua sekolah libur. Sebarkan ke 10 grup sekarang!" Ciri hoaks pada pesan ini adalah ...', options: ['Ditulis dengan sopan dan ada sumber resmi', 'Huruf kapital, desakan menyebar, dan tanpa sumber', 'Ada tanggal dan nama pengirim resmi', 'Diumumkan di situs resmi sekolah'], correct: 1, explanation: 'Huruf kapital berlebihan, desakan menyebar, dan tanpa sumber adalah tanda bahaya hoaks.' },
      { question: 'Informasi yang paling aman dibagikan secara publik adalah ...', options: ['Alamat rumah', 'Nomor telepon', 'Lokasi saat ini', 'Hobi dan warna favorit'], correct: 3, explanation: 'Hobi dan warna favorit tidak bisa dipakai untuk menemukan atau menghubungimu.' },
      { question: 'Akun asing meminta foto pribadimu. Sebaiknya kamu ...', options: ['Mengirimnya agar tidak dimusuhi', 'Meminta imbalan dulu', 'Tidak mengirim, menyimpan bukti, memblokir dan melaporkan, lalu bercerita kepada orang dewasa tepercaya', 'Menghapus akunmu lalu diam saja'], correct: 2, explanation: 'Jangan mengirim foto pribadi. Simpan bukti, blokir dan laporkan, lalu minta bantuan orang dewasa tepercaya. Kamu tidak salah.' },
    ],
  },
  {
    id: 'smp-empati', title: 'Empati dan peran saksi', subject: 'Karakter', summary: 'Tidak ikut menyakiti, menemani, dan mencari bantuan.',
    material: [
      'Perundungan adalah perilaku menyakiti yang dilakukan berulang kepada orang yang sulit membela diri, termasuk lewat dunia maya. Empati berarti berusaha memahami perasaan orang lain.',
      'Saksi punya peran penting: tidak ikut menertawakan, menemani temanmu, dan melapor kepada orang dewasa tepercaya. Kamu tidak harus melawan pelaku sendirian; keselamatanmu juga penting.',
    ],
    questions: [
      { question: 'Perilaku yang termasuk perundungan adalah ...', options: ['Bercanda yang disukai semua orang', 'Berbeda pendapat dengan sopan', 'Mengejek berulang kepada teman yang tidak nyaman', 'Bermain bersama saat istirahat'], correct: 2, explanation: 'Perundungan menyakiti, dilakukan berulang, dan korbannya sulit membela diri.' },
      { question: 'Temanmu terlihat murung setelah diejek. Kalimat empati yang paling tepat adalah ...', options: ['"Ah, begitu saja kok sedih."', '"Makanya jangan aneh-aneh."', '"Lupakan saja, nanti juga hilang."', '"Aku lihat kamu sedih. Mau cerita?"'], correct: 3, explanation: 'Kalimat ini menunjukkan kamu peduli dan memberi ruang aman tanpa memaksa atau menyalahkan.' },
      { question: 'Di grup kelas, beberapa anak terus mengirim stiker ejekan untuk foto temanmu. Langkah yang baik adalah ...', options: ['Tidak ikut, menemani temanmu, dan melapor ke orang dewasa tepercaya', 'Ikut mengirim stiker ejekan', 'Membalas dengan ejekan ke pelaku', 'Keluar grup tanpa berbuat apa-apa'], correct: 0, explanation: 'Saksi yang baik tidak ikut menyakiti, mendukung korban, dan mencari bantuan orang dewasa tepercaya.' },
      { question: 'Jika menolong langsung terasa berbahaya, kamu sebaiknya ...', options: ['Menghadapi sendirian', 'Mencari bantuan orang dewasa', 'Diam dan melupakannya', 'Merekam lalu menyebarkannya'], correct: 1, explanation: 'Keselamatanmu juga penting. Orang dewasa tepercaya bisa membantu dengan aman.' },
    ],
  },
];

export const smpLessonById = (id: string) => smpLessons.find((lesson) => lesson.id === id);
export const smpQuizIds = smpLessons.map((lesson) => lesson.id) as SmpQuizId[];

export const smpChallenges = {
  'smp-langkah-awal': { title: 'Langkah awal', text: 'Selesaikan dua latihan apa saja.', xp: 10 },
  'smp-warga-digital': { title: 'Warga digital baik', text: 'Selesaikan latihan jejak digital dan empati.', xp: 15 },
  'smp-pelajar-aktif': { title: 'Pelajar aktif', text: 'Selesaikan empat latihan apa saja.', xp: 20 },
  'smp-semua-latihan': { title: 'Penjelajah SMP', text: 'Selesaikan keenam latihan.', xp: 30 },
} as const;
export type SmpChallengeId = keyof typeof smpChallenges;

// Must match private.learning_levels for band 'smp'.
export const smpLevels = [
  { level: 1, minXp: 0, title: 'Pendatang Baru' },
  { level: 2, minXp: 25, title: 'Pembelajar Aktif' },
  { level: 3, minXp: 50, title: 'Penjaga Teman' },
  { level: 4, minXp: 80, title: 'Bintang Kelas' },
  { level: 5, minXp: 105, title: 'Penggerak Positif' },
  { level: 6, minXp: 135, title: 'Pelindung Muda' },
] as const;

export const smpBadges = [
  ...smpLessons.map((lesson) => ({ id: lesson.id, kind: 'quiz' as const, title: lesson.subject, text: `Selesaikan latihan ${lesson.title}.` })),
  ...(Object.entries(smpChallenges) as [SmpChallengeId, (typeof smpChallenges)[SmpChallengeId]][]).map(([id, c]) => ({ id, kind: 'challenge' as const, title: c.title, text: `Ambil hadiah tantangan ${c.title}.` })),
];

export function smpLevelTitle(level: number): string {
  return smpLevels.find((item) => item.level === level)?.title ?? smpLevels[0].title;
}
