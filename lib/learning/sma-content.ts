// SMA (grade 10-12) lessons. Answer indexes must match private.sma_quizzes (checked in tests).
// SMA has no XP or ranking on purpose: progress is only "done or not", visible to the student alone.
import type { Question } from './smp-content';

export type SmaQuizId = 'sma-matematika' | 'sma-fisika' | 'sma-kimia' | 'sma-bahasa-indonesia' | 'sma-bahasa-inggris' | 'sma-keamanan-digital' | 'sma-relasi-sehat';
export type SmaLesson = { id: SmaQuizId; title: string; subject: string; summary: string; material: string[]; questions: Question[] };

export const smaLessons: SmaLesson[] = [
  {
    id: 'sma-matematika', title: 'Fungsi linear dan gradien', subject: 'Matematika', summary: 'Membaca kemiringan garis dan titik potongnya.',
    material: [
      'Fungsi linear berbentuk f(x) = mx + c. Angka m adalah gradien (kemiringan garis) dan c adalah titik potong dengan sumbu y.',
      'Gradien dari dua titik (x₁, y₁) dan (x₂, y₂) dihitung dengan m = (y₂ − y₁) ÷ (x₂ − x₁). Gradien positif berarti garis naik, negatif berarti turun.',
      'Titik potong dengan sumbu x didapat saat f(x) = 0. Contoh: 2x − 6 = 0, sehingga x = 3.',
    ],
    questions: [
      { question: 'Jika f(x) = 2x + 3, berapa nilai f(4)?', options: ['8', '14', '11', '5'], correct: 2, explanation: 'Ganti x dengan 4: f(4) = 2 × 4 + 3 = 8 + 3 = 11.' },
      { question: 'Gradien garis y = −3x + 5 adalah ...', options: ['5', '3', '−5', '−3'], correct: 3, explanation: 'Pada bentuk y = mx + c, gradien adalah koefisien x, yaitu −3. Garisnya turun.' },
      { question: 'Gradien garis yang melalui A(1, 2) dan B(3, 8) adalah ...', options: ['3', '2', '6', '4'], correct: 0, explanation: 'm = (8 − 2) ÷ (3 − 1) = 6 ÷ 2 = 3.' },
      { question: 'Garis y = 4x − 8 memotong sumbu x di ...', options: ['x = −2', 'x = 2', 'x = 8', 'x = 4'], correct: 1, explanation: 'Di sumbu x, nilai y = 0: 4x − 8 = 0, jadi 4x = 8 dan x = 2.' },
    ],
  },
  {
    id: 'sma-fisika', title: 'Gerak lurus', subject: 'Fisika', summary: 'Kecepatan tetap dan percepatan tetap.',
    material: [
      'Gerak lurus beraturan (GLB): kecepatan tetap. Jarak = kecepatan × waktu, atau v = s ÷ t.',
      'Gerak lurus berubah beraturan (GLBB): percepatan tetap, sehingga kecepatan berubah teratur. Rumusnya v = v₀ + a × t.',
      'Satuan SI: jarak dalam meter (m), kecepatan dalam m/s, percepatan dalam m/s².',
    ],
    questions: [
      { question: 'Sepeda menempuh 100 m dalam 20 s dengan kecepatan tetap. Kecepatannya ...', options: ['2 m/s', '20 m/s', '5 m/s', '2000 m/s'], correct: 2, explanation: 'v = s ÷ t = 100 ÷ 20 = 5 m/s.' },
      { question: 'Ciri gerak lurus beraturan adalah ...', options: ['Percepatannya bertambah', 'Kecepatannya tetap', 'Bendanya selalu diam', 'Arahnya selalu berubah'], correct: 1, explanation: 'GLB bergerak dengan kecepatan tetap, jadi jarak yang ditempuh tiap detik selalu sama.' },
      { question: 'Mobil mulai dari diam dengan percepatan 2 m/s² selama 5 s. Kecepatan akhirnya ...', options: ['7 m/s', '2,5 m/s', '12 m/s', '10 m/s'], correct: 3, explanation: 'v = v₀ + a × t = 0 + 2 × 5 = 10 m/s.' },
      { question: 'Satuan percepatan dalam SI adalah ...', options: ['m/s²', 'm/s', 'km/jam', 'm'], correct: 0, explanation: 'Percepatan adalah perubahan kecepatan (m/s) setiap detik, jadi satuannya m/s².' },
    ],
  },
  {
    id: 'sma-kimia', title: 'Asam, basa, dan pH', subject: 'Kimia', summary: 'Mengenali sifat larutan dari pH dan lakmus.',
    material: [
      'Skala pH menunjukkan sifat larutan: pH kurang dari 7 asam, pH 7 netral, dan pH lebih dari 7 basa.',
      'Kertas lakmus membantu mengenali sifat larutan: asam mengubah lakmus biru menjadi merah, basa mengubah lakmus merah menjadi biru.',
      'Contoh di rumah: cuka dan air jeruk bersifat asam, air sabun bersifat basa, air murni netral.',
    ],
    questions: [
      { question: 'Larutan dengan pH 3 bersifat ...', options: ['Basa', 'Asam', 'Netral', 'Tidak dapat ditentukan'], correct: 1, explanation: 'pH di bawah 7 berarti asam. Makin kecil pH, makin kuat asamnya.' },
      { question: 'Kertas lakmus merah dicelupkan ke larutan dan berubah menjadi biru. Larutannya bersifat ...', options: ['Asam', 'Netral', 'Tidak dapat ditentukan', 'Basa'], correct: 3, explanation: 'Basa mengubah lakmus merah menjadi biru.' },
      { question: 'Bahan di rumah yang bersifat basa adalah ...', options: ['Air sabun', 'Cuka', 'Air jeruk', 'Air murni'], correct: 0, explanation: 'Sabun bersifat basa. Cuka dan air jeruk asam, air murni netral.' },
      { question: 'Air murni pada suhu ruang memiliki pH sekitar ...', options: ['1', '14', '7', '3'], correct: 2, explanation: 'Air murni netral, pH-nya sekitar 7.' },
    ],
  },
  {
    id: 'sma-bahasa-indonesia', title: 'Kalimat efektif', subject: 'Bahasa Indonesia', summary: 'Hemat kata, jelas, dan tidak ambigu.',
    material: [
      'Kalimat efektif menyampaikan maksud dengan tepat: subjek dan predikat jelas, hemat kata, logis, dan tidak bermakna ganda.',
      'Hindari kata yang berlebihan. "Para siswa-siswa" cukup ditulis "para siswa", dan "naik ke atas" cukup "naik".',
      'Kata depan seperti "di" atau "dalam" di awal kalimat bisa membuat subjek kabur. "Di sekolah kami mengadakan lomba" lebih baik ditulis "Sekolah kami mengadakan lomba".',
    ],
    questions: [
      { question: 'Kalimat yang efektif adalah ...', options: ['Para siswa-siswa berkumpul di aula.', 'Para siswa-siswa sedang pada berkumpul di aula.', 'Para siswa berkumpul di aula.', 'Para siswa-siswa pada berkumpul.'], correct: 2, explanation: '"Para" sudah bermakna jamak, jadi kata "siswa" tidak perlu diulang.' },
      { question: '"Kami naik ke atas panggung." Kata yang berlebihan adalah ...', options: ['Kami', 'panggung', 'naik', 'atas'], correct: 3, explanation: 'Naik sudah berarti bergerak ke atas. Cukup tulis "Kami naik ke panggung."' },
      { question: 'Ciri kalimat efektif adalah ...', options: ['Hemat kata dan jelas maknanya', 'Memakai kata sebanyak mungkin', 'Selalu diawali kata sambung', 'Memakai bahasa gaul'], correct: 0, explanation: 'Kalimat efektif hemat kata, jelas, logis, dan tidak bermakna ganda.' },
      { question: 'Perbaikan yang tepat untuk "Di sekolah kami mengadakan pentas seni." adalah ...', options: ['Di sekolah kami pentas seni.', 'Sekolah kami mengadakan pentas seni.', 'Di sekolah kami, mengadakan pentas.', 'Di dalam sekolah kami mengadakan pentas seni.'], correct: 1, explanation: 'Tanpa kata "di", subjeknya menjadi jelas: sekolah kami.' },
    ],
  },
  {
    id: 'sma-bahasa-inggris', title: 'Passive voice', subject: 'Bahasa Inggris', summary: 'Kalimat yang fokus pada hasil, bukan pelaku.',
    material: [
      'Kalimat pasif dipakai saat hasil atau objek lebih penting daripada pelakunya. Polanya: be + kata kerja bentuk ketiga (V3).',
      'Present: "The letter is written by Rina." Past: "The windows were cleaned yesterday." Pakai was untuk subjek tunggal dan were untuk jamak.',
      'Beberapa V3 tidak beraturan: build → built, write → written, eat → eaten.',
    ],
    questions: [
      { question: 'The passive form of "Rina writes a letter." is ...', options: ['A letter writes by Rina.', 'A letter is written by Rina.', 'A letter was write by Rina.', 'A letter is write by Rina.'], correct: 1, explanation: 'Present passive: is + V3. Write → written.' },
      { question: 'The windows ___ cleaned yesterday.', options: ['is', 'was', 'are', 'were'], correct: 3, explanation: 'Windows jamak dan kejadiannya kemarin (lampau), jadi pakai were.' },
      { question: 'The V3 form of "build" is ...', options: ['built', 'builded', 'building', 'builds'], correct: 0, explanation: 'Build tidak beraturan: build, built, built.' },
      { question: 'Which sentence is passive?', options: ['They play football.', 'She is eating cake.', 'The cake was eaten.', 'We eat cake.'], correct: 2, explanation: 'Was + eaten (be + V3) adalah pola kalimat pasif.' },
    ],
  },
  {
    id: 'sma-keamanan-digital', title: 'Pemerasan online dan jejak digital', subject: 'Keamanan digital', summary: 'Tanda bahaya dan langkah aman saat diancam.',
    material: [
      'Pemerasan online terjadi saat seseorang mengancam menyebarkan foto atau informasi pribadimu kecuali kamu menuruti permintaannya, misalnya mengirim uang atau foto lain. Itu kesalahan pelaku, bukan kamu.',
      'Langkah aman: jangan menuruti dan jangan mengirim apa pun lagi, simpan bukti dengan tangkapan layar, blokir dan laporkan akunnya di platform, lalu ceritakan ke orang dewasa tepercaya.',
      'Tanda bahaya sejak awal: akun baru yang cepat akrab, memuji berlebihan, meminta pindah ke aplikasi lain, lalu meminta foto pribadi. Apa pun yang dikirim bisa disalin dan disebar tanpa izinmu.',
    ],
    questions: [
      { question: 'Seseorang mengirim pesan: "Kirim uang sekarang, atau fotomu kusebar." Langkah yang tepat adalah ...', options: ['Langsung membayar supaya selesai', 'Hapus semua pesan dan diam saja', 'Simpan bukti, jangan menuruti, dan ceritakan ke orang dewasa tepercaya', 'Membalas dengan ancaman'], correct: 2, explanation: 'Menuruti pelaku biasanya membuat ancaman berlanjut. Bukti membantu orang dewasa menolongmu.' },
      { question: 'Jika seseorang menjadi korban pemerasan online, siapa yang salah?', options: ['Korban karena pernah percaya', 'Pelaku yang mengancam', 'Teman yang mengetahuinya', 'Korban dan pelaku sama-sama salah'], correct: 1, explanation: 'Yang salah selalu pelaku. Korban berhak dibantu tanpa disalahkan.' },
      { question: 'Mengapa sebaiknya tidak mengirim foto pribadi, bahkan ke orang dekat?', options: ['Foto bisa disalin dan disebar tanpa izinmu', 'Kualitas fotonya turun', 'Kuota internet cepat habis', 'Foto akan terhapus otomatis'], correct: 0, explanation: 'Setelah terkirim, kamu tidak bisa mengendalikan foto itu lagi.' },
      { question: 'Akun baru cepat akrab, lalu meminta pindah ke aplikasi lain dan meminta foto. Ini ...', options: ['Hal biasa dalam pertemanan', 'Tanda dia tulus', 'Kesempatan mendapat teman baru', 'Tanda bahaya: hentikan dan ceritakan'], correct: 3, explanation: 'Pola ini sering dipakai pelaku. Hentikan percakapan dan cerita ke orang tepercaya.' },
    ],
  },
  {
    id: 'sma-relasi-sehat', title: 'Relasi sehat dan batasan', subject: 'Relasi sehat', summary: 'Saling menghormati, bukan mengontrol.',
    material: [
      'Relasi yang sehat, baik pertemanan maupun pacaran, berisi rasa hormat, kejujuran, dan kebebasan untuk tetap punya teman, kegiatan, dan privasi.',
      'Tanda tidak sehat: memeriksa HP atau meminta kata sandi, melarang bertemu teman, mengancam, merendahkan, atau memaksa melakukan sesuatu.',
      'Persetujuan harus sukarela dan bisa ditarik kapan saja. Diam, takut, atau terpaksa bukan persetujuan. Menolak hal yang membuatmu tidak nyaman adalah hakmu.',
    ],
    questions: [
      { question: 'Tanda relasi yang tidak sehat adalah ...', options: ['Saling mendukung cita-cita', 'Menghargai waktu bersama teman', 'Jujur tentang perasaan', 'Memaksa meminta kata sandi media sosial'], correct: 3, explanation: 'Meminta kata sandi adalah bentuk kontrol, bukan tanda sayang.' },
      { question: 'Persetujuan (consent) yang benar adalah ...', options: ['Diam berarti setuju', 'Sekali setuju berarti selamanya', 'Sukarela dan bisa ditarik kapan saja', 'Boleh dipaksa kalau sudah pacaran'], correct: 2, explanation: 'Persetujuan harus bebas, jelas, dan boleh berubah kapan saja.' },
      { question: 'Temanmu bercerita pacarnya sering marah kalau ia bertemu teman lain dan minta memeriksa HP-nya. Respons yang mendukung adalah ...', options: ['"Itu wajar, tandanya sayang."', '"Aku dengar. Itu tidak sehat. Mau cerita ke orang dewasa tepercaya bareng?"', '"Kamu yang salah, jangan bikin dia marah."', '"Ya sudah, turuti saja biar aman."'], correct: 1, explanation: 'Dengarkan tanpa menyalahkan, lalu tawarkan bantuan mencari orang dewasa tepercaya.' },
      { question: 'Menolak ajakan yang membuatmu tidak nyaman adalah ...', options: ['Hakmu', 'Tidak sopan', 'Tanda tidak sayang', 'Harus disertai alasan panjang'], correct: 0, explanation: 'Batasan pribadimu layak dihormati, tanpa perlu alasan panjang.' },
    ],
  },
];

export const smaLessonById = (id: string) => smaLessons.find((lesson) => lesson.id === id);
export const smaQuizIds = smaLessons.map((lesson) => lesson.id);

// Mirrors private.sma_levels (migration 38): 10 XP for each lesson answered fully right the first time.
export const smaXpPerLesson = 10;
export const smaLevels = [
  { level: 1, minXp: 0, title: 'Penjelajah' },
  { level: 2, minXp: 10, title: 'Pemikir Kritis' },
  { level: 3, minXp: 20, title: 'Pendengar Baik' },
  { level: 4, minXp: 40, title: 'Penggerak Diskusi' },
  { level: 5, minXp: 55, title: 'Teladan Sebaya' },
  { level: 6, minXp: 70, title: 'Pemimpin Muda' },
] as const;

export function smaLevelTitle(level: number): string {
  return smaLevels.find((item) => item.level === level)?.title ?? smaLevels[0].title;
}

// Share of the way from this level's XP to the next one (100 at the top level).
export function smaLevelPercent(xp: number, level: number): number {
  const here = smaLevels.find((l) => l.level === level) ?? smaLevels[0];
  const next = smaLevels.find((l) => l.level === level + 1);
  if (!next) return 100;
  return Math.max(0, Math.min(100, Math.round(((xp - here.minXp) / (next.minXp - here.minXp)) * 100)));
}
