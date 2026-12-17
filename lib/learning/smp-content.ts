// SMP (grade 7-9) lessons. Answer indexes must match private.learning_quizzes (checked in tests).
export type Question = { question: string; options: [string, string, string]; correct: 0 | 1 | 2; explanation: string };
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
      { question: 'Berapa nilai x pada x + 7 = 15?', options: ['6', '8', '22'], correct: 1, explanation: 'x = 15 − 7 = 8.' },
      { question: 'Penyelesaian 3x = 18 adalah ...', options: ['x = 6', 'x = 15', 'x = 54'], correct: 0, explanation: '18 ÷ 3 = 6.' },
      { question: 'Jika 2x − 5 = 9, maka x = ...', options: ['2', '7', '14'], correct: 1, explanation: '2x = 14, jadi x = 7.' },
      { question: 'Mengapa kedua ruas harus diberi operasi yang sama?', options: ['Agar persamaan tetap seimbang', 'Agar angkanya lebih besar', 'Agar variabelnya hilang'], correct: 0, explanation: 'Operasi yang sama menjaga kesetaraan kedua ruas.' },
    ],
  },
  {
    id: 'smp-bahasa-indonesia', title: 'Teks eksposisi', subject: 'Bahasa Indonesia', summary: 'Tesis, argumentasi, dan penegasan ulang.',
    material: [
      'Teks eksposisi menjelaskan suatu gagasan dengan fakta dan alasan supaya pembaca paham atau yakin. Strukturnya: tesis (pernyataan pendapat), argumentasi (alasan dan bukti), dan penegasan ulang (kesimpulan).',
      'Kalimat utama memuat gagasan pokok paragraf, sedangkan kalimat penjelas memberi rincian. Gunakan kata penghubung seperti karena, oleh sebab itu, dan misalnya.',
    ],
    questions: [
      { question: 'Bagian teks eksposisi yang berisi pendapat penulis disebut ...', options: ['Tesis', 'Argumentasi', 'Penegasan ulang'], correct: 0, explanation: 'Tesis memuat pernyataan pendapat penulis.' },
      { question: '"Membaca setiap hari melatih konsentrasi karena otak terbiasa fokus." Kalimat ini berisi ...', options: ['Alasan yang mendukung pendapat', 'Perintah kepada pembaca', 'Cerita pengalaman pribadi'], correct: 0, explanation: 'Kalimat memberi alasan dengan kata karena.' },
      { question: 'Kata hubung yang menunjukkan akibat adalah ...', options: ['karena', 'oleh sebab itu', 'misalnya'], correct: 1, explanation: '"Oleh sebab itu" menghubungkan sebab dengan akibatnya.' },
      { question: 'Tujuan utama teks eksposisi adalah ...', options: ['Membuat pembaca tertawa', 'Menjelaskan gagasan dengan fakta dan alasan', 'Menceritakan kejadian berurutan'], correct: 1, explanation: 'Eksposisi menjelaskan dan meyakinkan dengan fakta.' },
    ],
  },
  {
    id: 'smp-ipa', title: 'Energi dan perubahannya', subject: 'IPA', summary: 'Energi berubah bentuk, jumlahnya tetap.',
    material: [
      'Energi tidak dapat diciptakan atau dimusnahkan, hanya berubah bentuk (hukum kekekalan energi). Lampu mengubah energi listrik menjadi cahaya dan panas; kipas angin mengubah energi listrik menjadi gerak.',
      'Energi potensial dimiliki benda karena kedudukannya, misalnya buku di rak. Energi kinetik dimiliki benda yang bergerak. Buku yang jatuh mengubah energi potensial menjadi kinetik.',
    ],
    questions: [
      { question: 'Perubahan energi pada kipas angin yang menyala adalah ...', options: ['Listrik menjadi gerak', 'Gerak menjadi listrik', 'Cahaya menjadi panas'], correct: 0, explanation: 'Kipas memakai listrik untuk bergerak.' },
      { question: 'Benda yang diam di tempat tinggi memiliki energi ...', options: ['Kinetik', 'Potensial', 'Bunyi'], correct: 1, explanation: 'Kedudukan tinggi menyimpan energi potensial.' },
      { question: 'Pernyataan benar tentang hukum kekekalan energi:', options: ['Energi dapat hilang sepenuhnya', 'Energi berubah bentuk tetapi jumlahnya tetap', 'Energi hanya ada pada benda bergerak'], correct: 1, explanation: 'Energi hanya berubah bentuk.' },
      { question: 'Lampu pijar menghasilkan cahaya dan juga ...', options: ['Panas', 'Suara keras', 'Air'], correct: 0, explanation: 'Sebagian energi listrik berubah menjadi panas.' },
    ],
  },
  {
    id: 'smp-bahasa-inggris', title: 'Simple present tense', subject: 'Bahasa Inggris', summary: 'Kebiasaan sehari-hari dan fakta.',
    material: [
      'Simple present tense dipakai untuk kebiasaan dan fakta. Untuk subjek he, she, it tambahkan -s atau -es pada kata kerja: "She walks to school."',
      'Untuk kalimat negatif dan tanya gunakan do atau does: "He does not like noodles." "Do you study at night?" Kata keterangan frekuensi: always, usually, sometimes, never.',
    ],
    questions: [
      { question: 'Choose the correct sentence.', options: ['She go to school at 6.30.', 'She goes to school at 6.30.', 'She going to school at 6.30.'], correct: 1, explanation: 'Subjek she memakai kata kerja dengan -es: goes.' },
      { question: 'Complete: He ___ not like spicy food.', options: ['do', 'does', 'is'], correct: 1, explanation: 'Subjek he memakai does untuk negatif.' },
      { question: 'The word "always" means ...', options: ['selalu', 'tidak pernah', 'kadang-kadang'], correct: 0, explanation: 'Always berarti selalu.' },
      { question: 'Which question is correct?', options: ['Does she plays the piano?', 'Do she play the piano?', 'Does she play the piano?'], correct: 2, explanation: 'Setelah does, kata kerja kembali ke bentuk dasar: play.' },
    ],
  },
  {
    id: 'smp-keamanan-digital', title: 'Jejak digital dan hoaks', subject: 'Keamanan digital', summary: 'Berpikir sebelum mengunggah dan membagikan.',
    material: [
      'Jejak digital adalah semua data yang kamu tinggalkan saat memakai internet: unggahan, komentar, dan foto. Jejak itu bisa bertahan lama dan dilihat orang lain, jadi pikir dulu sebelum mengunggah.',
      'Untuk menilai kabar, cek sumber, tanggal, dan apakah media tepercaya memberitakan hal yang sama. Jangan bagikan kabar yang membuatmu langsung marah atau takut sebelum memeriksanya.',
      'Jaga privasi: jangan membagikan alamat, nomor telepon, lokasi, atau kata sandi.',
    ],
    questions: [
      { question: 'Yang termasuk jejak digital adalah ...', options: ['Komentar dan foto yang kamu unggah', 'Hanya pesan yang sudah dihapus', 'Hanya kata sandimu'], correct: 0, explanation: 'Unggahan dan komentar meninggalkan jejak.' },
      { question: 'Sebelum membagikan kabar yang mengejutkan, langkah terbaik adalah ...', options: ['Langsung membagikan agar teman tahu', 'Memeriksa sumber dan tanggalnya', 'Menambahkan kata-kata yang lebih seram'], correct: 1, explanation: 'Periksa sumber dan tanggal sebelum membagikan.' },
      { question: 'Informasi yang sebaiknya tidak dibagikan secara publik adalah ...', options: ['Hobi umum', 'Alamat rumah dan lokasi saat ini', 'Warna favorit'], correct: 1, explanation: 'Alamat dan lokasi dapat membahayakan keselamatan.' },
      { question: 'Akun asing meminta foto pribadimu. Sebaiknya kamu ...', options: ['Mengirimnya agar tidak dimusuhi', 'Tidak membalas, menyimpan bukti, dan bercerita kepada orang dewasa tepercaya', 'Meminta imbalan dulu'], correct: 1, explanation: 'Jangan mengirim foto pribadi; minta bantuan orang dewasa tepercaya.' },
    ],
  },
  {
    id: 'smp-empati', title: 'Empati dan peran saksi', subject: 'Karakter', summary: 'Tidak ikut menyakiti, menemani, dan mencari bantuan.',
    material: [
      'Perundungan adalah perilaku menyakiti yang dilakukan berulang kepada orang yang sulit membela diri, termasuk lewat dunia maya. Empati berarti berusaha memahami perasaan orang lain.',
      'Saksi punya peran penting: tidak ikut menertawakan, menemani temanmu, dan melapor kepada orang dewasa tepercaya. Kamu tidak harus melawan pelaku sendirian; keselamatanmu juga penting.',
    ],
    questions: [
      { question: 'Perilaku yang termasuk perundungan adalah ...', options: ['Bercanda yang disukai semua orang', 'Mengejek berulang kepada teman yang tidak nyaman', 'Berbeda pendapat dengan sopan'], correct: 1, explanation: 'Perundungan bersifat menyakiti dan berulang.' },
      { question: 'Temanmu diejek di grup chat. Langkah yang baik adalah ...', options: ['Ikut mengirim stiker ejekan', 'Keluar grup tanpa berbuat apa-apa', 'Tidak ikut, menemani temanmu, dan melapor ke orang dewasa tepercaya'], correct: 2, explanation: 'Dukung korban dan cari bantuan orang dewasa tepercaya.' },
      { question: 'Empati artinya ...', options: ['Berusaha memahami perasaan orang lain', 'Merasa lebih baik dari orang lain', 'Menghindari semua orang'], correct: 0, explanation: 'Empati adalah memahami perasaan orang lain.' },
      { question: 'Jika menolong langsung terasa berbahaya, kamu sebaiknya ...', options: ['Menghadapi sendirian', 'Diam dan melupakannya', 'Mencari bantuan orang dewasa'], correct: 2, explanation: 'Keselamatanmu penting; minta bantuan orang dewasa.' },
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
