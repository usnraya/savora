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
    id: 'smp-bahasa-indonesia', title: 'Teks eksposisi', subject: 'Bahasa Indonesia', summary: 'Tesis, argumentasi, dan penegasan ulang.',
    material: [
      'Teks eksposisi menjelaskan suatu gagasan dengan fakta dan alasan supaya pembaca paham atau yakin. Strukturnya: tesis (pernyataan pendapat), argumentasi (alasan dan bukti), dan penegasan ulang (kesimpulan).',
      'Kalimat utama memuat gagasan pokok paragraf, sedangkan kalimat penjelas memberi rincian. Gunakan kata penghubung seperti karena, oleh sebab itu, dan misalnya.',
    ],
    questions: [
      { question: '"Sekolah sebaiknya menyediakan pojok baca di setiap kelas." Kalimat pembuka teks eksposisi ini disebut ...', options: ['Argumentasi', 'Tesis', 'Penegasan ulang', 'Orientasi'], correct: 1, explanation: 'Kalimat itu berisi pendapat penulis yang akan dibuktikan, jadi disebut tesis.' },
      { question: '"Membaca setiap hari melatih konsentrasi karena otak terbiasa fokus." Kalimat ini berisi ...', options: ['Perintah kepada pembaca', 'Cerita pengalaman pribadi', 'Alasan yang mendukung pendapat', 'Penegasan ulang'], correct: 2, explanation: 'Ada kata "karena" yang memberi alasan untuk mendukung pendapat. Itu ciri argumentasi.' },
      { question: '"Hujan turun deras sejak pagi. ___ upacara dipindahkan ke aula." Kata hubung yang tepat adalah ...', options: ['Karena', 'Misalnya', 'Selain itu', 'Oleh sebab itu'], correct: 3, explanation: 'Upacara dipindah adalah akibat dari hujan, jadi pakai kata hubung akibat: "Oleh sebab itu".' },
      { question: 'Tujuan utama teks eksposisi adalah ...', options: ['Menjelaskan gagasan dengan fakta dan alasan', 'Membuat pembaca tertawa', 'Menceritakan kejadian berurutan', 'Menggambarkan benda secara rinci'], correct: 0, explanation: 'Eksposisi menjelaskan gagasan dengan fakta dan alasan supaya pembaca paham atau yakin.' },
    ],
  },
  {
    id: 'smp-ipa', title: 'Energi dan perubahannya', subject: 'IPA', summary: 'Energi berubah bentuk, jumlahnya tetap.',
    material: [
      'Energi tidak dapat diciptakan atau dimusnahkan, hanya berubah bentuk (hukum kekekalan energi). Lampu mengubah energi listrik menjadi cahaya dan panas; kipas angin mengubah energi listrik menjadi gerak.',
      'Energi potensial dimiliki benda karena kedudukannya, misalnya buku di rak. Energi kinetik dimiliki benda yang bergerak. Buku yang jatuh mengubah energi potensial menjadi kinetik.',
    ],
    questions: [
      { question: 'Kipas angin menyala setelah steker dicolokkan. Perubahan energinya adalah ...', options: ['Gerak menjadi listrik', 'Listrik menjadi gerak', 'Cahaya menjadi panas', 'Panas menjadi bunyi'], correct: 1, explanation: 'Energi yang masuk adalah listrik, lalu baling-baling berputar. Jadi listrik berubah menjadi gerak.' },
      { question: 'Buku diam di atas rak setinggi 2 meter. Energi yang dimiliki buku itu adalah energi ...', options: ['Kinetik', 'Bunyi', 'Potensial', 'Cahaya'], correct: 2, explanation: 'Buku diam, tetapi berada di tempat tinggi. Kedudukan itu menyimpan energi potensial.' },
      { question: 'Pernyataan yang benar tentang hukum kekekalan energi adalah ...', options: ['Energi dapat hilang sepenuhnya', 'Energi hanya ada pada benda bergerak', 'Energi bisa dibuat dari ketiadaan', 'Energi berubah bentuk tetapi jumlahnya tetap'], correct: 3, explanation: 'Energi tidak dapat diciptakan atau dimusnahkan, hanya berubah bentuk.' },
      { question: 'Lampu pijar mengubah energi listrik menjadi cahaya dan juga ...', options: ['Air', 'Panas', 'Suara keras', 'Angin'], correct: 1, explanation: 'Udara di sekitar lampu pijar terasa hangat karena sebagian energi listrik berubah menjadi panas.' },
    ],
  },
  {
    id: 'smp-bahasa-inggris', title: 'Simple present tense', subject: 'Bahasa Inggris', summary: 'Kebiasaan sehari-hari dan fakta.',
    material: [
      'Simple present tense dipakai untuk kebiasaan dan fakta. Untuk subjek he, she, it tambahkan -s atau -es pada kata kerja: "She walks to school."',
      'Untuk kalimat negatif dan tanya gunakan do atau does: "He does not like noodles." "Do you study at night?" Kata keterangan frekuensi: always, usually, sometimes, never.',
    ],
    questions: [
      { question: 'Choose the correct sentence.', options: ['She go to school at 6.30.', 'She going to school at 6.30.', 'She goes to school at 6.30.', 'She gos to school at 6.30.'], correct: 2, explanation: 'Subjek she memakai kata kerja + -es untuk kata yang berakhiran o: go → goes.' },
      { question: 'Complete: He ___ not like spicy food.', options: ['do', 'is', 'are', 'does'], correct: 3, explanation: 'Subjek he, she, it memakai does untuk kalimat negatif: He does not like spicy food.' },
      { question: '"I always brush my teeth before bed." The word "always" means ...', options: ['tidak pernah', 'selalu', 'kadang-kadang', 'biasanya'], correct: 1, explanation: 'Always berarti selalu, yaitu dilakukan setiap kali.' },
      { question: 'Which question is correct?', options: ['Does she play the piano?', 'Does she plays the piano?', 'Do she play the piano?', 'Is she play the piano?'], correct: 0, explanation: 'Pakai does untuk subjek she, lalu kata kerja kembali ke bentuk dasar: play.' },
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
      { question: 'Yang termasuk jejak digital adalah ...', options: ['Hanya pesan yang sudah dihapus', 'Hanya kata sandimu', 'Komentar dan foto yang kamu unggah', 'Tidak ada, karena internet selalu lupa'], correct: 2, explanation: 'Unggahan, komentar, dan tanda suka meninggalkan jejak yang bisa bertahan lama.' },
      { question: 'Kamu menerima pesan berantai yang membuat panik. Langkah terbaik sebelum membagikannya adalah ...', options: ['Langsung membagikan agar teman tahu', 'Memeriksa sumber dan tanggalnya', 'Menambahkan kata-kata yang lebih seram', 'Membagikan ke grup kelas saja'], correct: 1, explanation: 'Huruf kapital, desakan menyebar, dan tanpa sumber adalah tanda hoaks. Periksa sumber dan tanggal dulu.' },
      { question: 'Informasi yang sebaiknya tidak dibagikan secara publik adalah ...', options: ['Hobi umum', 'Warna favorit', 'Judul buku kesukaan', 'Alamat rumah dan lokasi saat ini'], correct: 3, explanation: 'Alamat dan lokasi saat ini bisa dipakai orang asing untuk menemukanmu.' },
      { question: 'Akun asing meminta foto pribadimu. Sebaiknya kamu ...', options: ['Mengirimnya agar tidak dimusuhi', 'Meminta imbalan dulu', 'Tidak membalas, menyimpan bukti, dan bercerita kepada orang dewasa tepercaya', 'Menghapus akunmu lalu diam saja'], correct: 2, explanation: 'Jangan mengirim foto pribadi. Simpan bukti dan minta bantuan orang dewasa tepercaya. Kamu tidak salah.' },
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
      { question: 'Di grup kelas, beberapa anak terus mengirim stiker ejekan untuk foto temanmu. Langkah yang baik adalah ...', options: ['Ikut mengirim stiker ejekan', 'Keluar grup tanpa berbuat apa-apa', 'Membalas dengan ejekan ke pelaku', 'Tidak ikut, menemani temanmu, dan melapor ke orang dewasa tepercaya'], correct: 3, explanation: 'Saksi yang baik tidak ikut menyakiti, mendukung korban, dan mencari bantuan orang dewasa tepercaya.' },
      { question: 'Empati artinya ...', options: ['Berusaha memahami perasaan orang lain', 'Merasa lebih baik dari orang lain', 'Menghindari semua orang', 'Selalu setuju dengan teman'], correct: 0, explanation: 'Empati adalah berusaha memahami apa yang dirasakan orang lain.' },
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
