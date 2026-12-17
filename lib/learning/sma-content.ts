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
      { question: 'Jika f(x) = 2x + 3, berapa nilai f(4)?', options: ['8', '11', '14'], correct: 1, explanation: '2 × 4 + 3 = 11.' },
      { question: 'Gradien garis y = −3x + 5 adalah ...', options: ['5', '−3', '3'], correct: 1, explanation: 'Gradien adalah koefisien x, yaitu −3.' },
      { question: 'Gradien garis yang melalui (1, 2) dan (3, 8) adalah ...', options: ['3', '2', '6'], correct: 0, explanation: '(8 − 2) ÷ (3 − 1) = 6 ÷ 2 = 3.' },
      { question: 'Garis y = 4x − 8 memotong sumbu x di ...', options: ['x = −2', 'x = 2', 'x = 8'], correct: 1, explanation: '4x − 8 = 0, jadi x = 2.' },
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
      { question: 'Sepeda menempuh 100 m dalam 20 s dengan kecepatan tetap. Kecepatannya ...', options: ['2 m/s', '5 m/s', '2000 m/s'], correct: 1, explanation: '100 ÷ 20 = 5 m/s.' },
      { question: 'Ciri gerak lurus beraturan adalah ...', options: ['Kecepatannya tetap', 'Percepatannya bertambah', 'Bendanya selalu diam'], correct: 0, explanation: 'GLB bergerak dengan kecepatan tetap, tanpa percepatan.' },
      { question: 'Mobil mulai dari diam dengan percepatan 2 m/s² selama 5 s. Kecepatan akhirnya ...', options: ['7 m/s', '10 m/s', '2,5 m/s'], correct: 1, explanation: 'v = 0 + 2 × 5 = 10 m/s.' },
      { question: 'Satuan percepatan dalam SI adalah ...', options: ['m/s', 'm/s²', 'km/jam'], correct: 1, explanation: 'Percepatan adalah perubahan kecepatan per detik: m/s².' },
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
      { question: 'Larutan dengan pH 3 bersifat ...', options: ['Basa', 'Netral', 'Asam'], correct: 2, explanation: 'pH di bawah 7 berarti asam.' },
      { question: 'Lakmus merah berubah menjadi biru. Larutannya bersifat ...', options: ['Basa', 'Asam', 'Netral'], correct: 0, explanation: 'Basa membirukan lakmus merah.' },
      { question: 'Bahan di rumah yang bersifat basa adalah ...', options: ['Cuka', 'Air sabun', 'Air jeruk'], correct: 1, explanation: 'Sabun bersifat basa; cuka dan jeruk asam.' },
      { question: 'Air murni pada suhu ruang memiliki pH sekitar ...', options: ['1', '7', '14'], correct: 1, explanation: 'Air murni netral, pH sekitar 7.' },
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
      { question: 'Kalimat yang efektif adalah ...', options: ['Para siswa-siswa berkumpul di aula.', 'Para siswa berkumpul di aula.', 'Para siswa-siswa sedang pada berkumpul di aula.'], correct: 1, explanation: '"Para" sudah bermakna jamak, jadi kata tidak perlu diulang.' },
      { question: '"Kami naik ke atas panggung." Kata yang berlebihan adalah ...', options: ['Kami', 'atas', 'panggung'], correct: 1, explanation: 'Naik sudah berarti ke atas, cukup "naik ke panggung".' },
      { question: 'Ciri kalimat efektif adalah ...', options: ['Memakai kata sebanyak mungkin', 'Hemat kata dan jelas maknanya', 'Selalu diawali kata sambung'], correct: 1, explanation: 'Kalimat efektif hemat dan jelas.' },
      { question: 'Perbaikan untuk "Di sekolah kami mengadakan pentas seni." adalah ...', options: ['Sekolah kami mengadakan pentas seni.', 'Di sekolah kami pentas seni.', 'Di sekolah kami, mengadakan pentas.'], correct: 0, explanation: 'Tanpa "di", subjeknya menjadi jelas: sekolah kami.' },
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
      { question: 'The passive form of "Rina writes a letter." is ...', options: ['A letter is written by Rina.', 'A letter writes by Rina.', 'A letter was write by Rina.'], correct: 0, explanation: 'Present passive: is + written.' },
      { question: 'The windows ___ cleaned yesterday.', options: ['is', 'was', 'were'], correct: 2, explanation: 'Windows jamak dan lampau, jadi were.' },
      { question: 'The V3 form of "build" is ...', options: ['builded', 'built', 'building'], correct: 1, explanation: 'Build tidak beraturan: build, built, built.' },
      { question: 'Which sentence is passive?', options: ['They play football.', 'The cake was eaten.', 'She is eating cake.'], correct: 1, explanation: 'Was + eaten adalah pola pasif.' },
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
      { question: 'Seseorang mengancam menyebarkan fotomu kecuali kamu mengirim uang. Langkah yang tepat adalah ...', options: ['Langsung membayar supaya selesai', 'Simpan bukti, jangan menuruti, dan ceritakan ke orang dewasa tepercaya', 'Hapus semua pesan dan diam saja'], correct: 1, explanation: 'Menuruti pelaku biasanya membuat ancaman berlanjut. Bukti membantu orang dewasa menolongmu.' },
      { question: 'Jika seseorang menjadi korban pemerasan online, siapa yang salah?', options: ['Pelaku yang mengancam', 'Korban karena pernah percaya', 'Teman yang mengetahuinya'], correct: 0, explanation: 'Yang salah selalu pelaku. Korban berhak dibantu tanpa disalahkan.' },
      { question: 'Mengapa sebaiknya tidak mengirim foto pribadi, bahkan ke orang dekat?', options: ['Kualitas fotonya turun', 'Foto bisa disalin dan disebar tanpa izinmu', 'Kuota internet cepat habis'], correct: 1, explanation: 'Setelah terkirim, kamu tidak bisa mengendalikan foto itu lagi.' },
      { question: 'Akun baru cepat akrab, lalu meminta pindah ke aplikasi lain dan meminta foto. Ini ...', options: ['Tanda bahaya: hentikan dan ceritakan', 'Hal biasa dalam pertemanan', 'Tanda dia tulus'], correct: 0, explanation: 'Pola ini sering dipakai pelaku. Hentikan percakapan dan cerita ke orang tepercaya.' },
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
      { question: 'Tanda relasi yang tidak sehat adalah ...', options: ['Saling mendukung cita-cita', 'Memaksa meminta kata sandi media sosial', 'Menghargai waktu bersama teman'], correct: 1, explanation: 'Meminta kata sandi adalah bentuk kontrol, bukan tanda sayang.' },
      { question: 'Persetujuan (consent) yang benar adalah ...', options: ['Diam berarti setuju', 'Sukarela dan bisa ditarik kapan saja', 'Sekali setuju berarti selamanya'], correct: 1, explanation: 'Persetujuan harus bebas dan boleh berubah.' },
      { question: 'Temanmu bercerita pacarnya sering marah kalau ia bertemu teman lain. Respons yang mendukung adalah ...', options: ['"Itu wajar, tandanya sayang."', '"Kamu yang salah, jangan bikin dia marah."', '"Aku dengar. Itu tidak sehat. Mau cerita ke orang dewasa tepercaya bareng?"'], correct: 2, explanation: 'Dengarkan tanpa menyalahkan, lalu tawarkan bantuan mencari orang dewasa tepercaya.' },
      { question: 'Menolak ajakan yang membuatmu tidak nyaman adalah ...', options: ['Hakmu', 'Tidak sopan', 'Tanda tidak sayang'], correct: 0, explanation: 'Batasan pribadimu layak dihormati.' },
    ],
  },
];

export const smaLessonById = (id: string) => smaLessons.find((lesson) => lesson.id === id);
export const smaQuizIds = smaLessons.map((lesson) => lesson.id);
