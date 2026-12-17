// SD lessons and question banks. Display content only: the database grades answers and awards XP.
// The answer key of every quiz must match private.learning_quizzes (checked in tests/learning.test.ts).
import type { StickerName } from '@/components/student-app/kids';
import type { QuizId } from './content';

export type SdQuestion = { question: string; options: [string, string, string]; correct: 0 | 1 | 2; explanation: string };
export type SdLesson = {
  id: QuizId;
  subject: string;
  title: string;
  lead: string;
  sticker: StickerName;
  tone: 'sun' | 'lilac' | 'mint' | 'peach' | 'rose' | 'sky';
  cards: { title: string; text: string }[];
  example?: { title: string; text: string };
  remember: string;
  // Shown above the quiz when the questions need a text to read (e.g. a short story).
  quizIntro?: { title: string; text: string };
  questions: SdQuestion[];
};

export const sdLessons: Record<QuizId, SdLesson> = {
  matematika: {
    id: 'matematika',
    subject: 'Matematika',
    title: 'Pecahan dan persen',
    lead: 'Ubah pecahan menjadi persen dan hitung persen dari suatu jumlah.',
    sticker: 'calc',
    tone: 'sun',
    cards: [
      { title: 'Persen artinya per seratus', text: '25% sama dengan 25/100, atau 1/4 jika disederhanakan.' },
      { title: 'Pecahan ke persen', text: 'Bagi pembilang dengan penyebut, lalu kalikan 100%. Contoh: 3/4 = 3 ÷ 4 × 100% = 75%.' },
      { title: 'Persen dari suatu jumlah', text: 'Kalikan jumlahnya dengan pecahan persennya. Contoh: 25% dari 20 = 25/100 × 20 = 5.' },
    ],
    remember: 'Setengah = 50%, seperempat = 25%, tiga perempat = 75%.',
    questions: [
      { question: 'Berapa persen nilai 1/2?', options: ['25%', '50%', '75%'], correct: 1, explanation: '1 ÷ 2 × 100% = 50%.' },
      { question: 'Pecahan paling sederhana yang sama dengan 25% adalah ...', options: ['1/4', '1/2', '3/4'], correct: 0, explanation: '25% = 25/100 = 1/4.' },
      { question: 'Berapa nilai 20% dari 30?', options: ['3', '6', '15'], correct: 1, explanation: '20/100 × 30 = 6.' },
    ],
  },
  'bahasa-indonesia': {
    id: 'bahasa-indonesia',
    subject: 'Bahasa Indonesia',
    title: 'Ide pokok paragraf',
    lead: 'Temukan gagasan utama dan kalimat penjelas dalam paragraf.',
    sticker: 'abc',
    tone: 'lilac',
    cards: [
      { title: 'Apa itu ide pokok?', text: 'Ide pokok adalah gagasan utama yang dibahas dalam paragraf. Kalimat penjelas memberi rincian atau contoh.' },
      { title: 'Cara menemukannya', text: 'Baca seluruh paragraf, cari hal yang paling banyak dibahas, lalu ringkas dengan bahasamu sendiri.' },
      { title: 'Letaknya bisa di mana saja', text: 'Ide pokok bisa di awal, di akhir, atau tersirat di seluruh paragraf.' },
    ],
    example: { title: 'Contoh', text: 'Perpustakaan sekolah nyaman untuk membaca. Raknya rapi dan ruangannya terang. Ide pokoknya: perpustakaan sekolah nyaman untuk membaca.' },
    remember: 'Kalimat penjelas selalu mendukung ide pokok.',
    questions: [
      {
        question: 'Taman sekolah dirawat bersama. Siswa menyiram tanaman dan membersihkan daun kering. Apa ide pokok paragraf tersebut?',
        options: ['Taman sekolah dirawat bersama', 'Siswa hanya menyiram tanaman', 'Daun kering dijual'],
        correct: 0,
        explanation: 'Kegiatan menyiram dan membersihkan daun mendukung gagasan bahwa taman dirawat bersama.',
      },
      {
        question: 'Kalimat manakah yang menjadi rincian pendukung untuk ide “Bersepeda baik bagi kesehatan”?',
        options: ['Sepeda tersedia dalam berbagai warna', 'Bersepeda melatih otot kaki', 'Sepeda disimpan di garasi'],
        correct: 1,
        explanation: 'Melatih otot kaki menjelaskan manfaat bersepeda bagi kesehatan.',
      },
      {
        question: 'Rina membawa botol minum pakai ulang. Ia juga memakai tas belanja kain. Kebiasaan Rina membantu mengurangi sampah. Apa ide pokok paragraf tersebut?',
        options: ['Rina membeli botol baru setiap hari', 'Tas kain selalu berwarna cerah', 'Kebiasaan Rina membantu mengurangi sampah'],
        correct: 2,
        explanation: 'Kalimat terakhir menyatakan gagasan utama; dua kalimat sebelumnya memberikan contoh kebiasaan Rina.',
      },
    ],
  },
  ipa: {
    id: 'ipa',
    subject: 'IPA',
    title: 'Makhluk hidup dan lingkungan',
    lead: 'Kenali rantai makanan dan cara menjaga keseimbangan alam.',
    sticker: 'leaf',
    tone: 'mint',
    cards: [
      { title: 'Produsen', text: 'Tumbuhan membuat makanannya sendiri dengan bantuan sinar matahari. Karena itu tumbuhan disebut produsen.' },
      { title: 'Konsumen', text: 'Hewan memakan makhluk lain. Pemakan tumbuhan disebut herbivora, pemakan daging karnivora, pemakan keduanya omnivora.' },
      { title: 'Pengurai', text: 'Jamur dan bakteri menguraikan makhluk yang sudah mati sehingga tanah kembali subur.' },
    ],
    example: { title: 'Contoh rantai makanan', text: 'Padi → tikus → ular. Kalau ular berkurang, tikus bisa bertambah banyak dan merusak sawah.' },
    remember: 'Setiap makhluk hidup punya peran. Kalau satu hilang, yang lain ikut terganggu.',
    questions: [
      { question: 'Dalam rantai makanan, tumbuhan berperan sebagai ...', options: ['Produsen', 'Konsumen', 'Pengurai'], correct: 0, explanation: 'Tumbuhan membuat makanannya sendiri, jadi disebut produsen.' },
      { question: 'Rantai makanan: padi → tikus → ular. Jika ular banyak diburu, jumlah tikus akan ...', options: ['Bertambah', 'Berkurang', 'Tetap sama'], correct: 0, explanation: 'Pemangsa tikus berkurang, jadi tikus bisa berkembang biak lebih banyak.' },
      { question: 'Jamur yang menguraikan daun busuk disebut ...', options: ['Produsen', 'Pengurai', 'Karnivora'], correct: 1, explanation: 'Jamur dan bakteri menguraikan sisa makhluk hidup, jadi disebut pengurai.' },
      { question: 'Kegiatan mana yang membantu menjaga lingkungan?', options: ['Membuang sampah ke sungai', 'Menanam pohon', 'Menebang hutan terus-menerus'], correct: 1, explanation: 'Pohon menjadi rumah hewan, menahan air, dan membuat udara lebih segar.' },
      { question: 'Hewan yang hanya memakan tumbuhan disebut ...', options: ['Karnivora', 'Omnivora', 'Herbivora'], correct: 2, explanation: 'Herbivora adalah pemakan tumbuhan, misalnya kambing dan sapi.' },
    ],
  },
  ips: {
    id: 'ips',
    subject: 'IPS',
    title: 'Mengenal negara ASEAN',
    lead: 'Kenali negara tetangga Indonesia dan kerja sama di Asia Tenggara.',
    sticker: 'globe',
    tone: 'peach',
    cards: [
      { title: 'Apa itu ASEAN?', text: 'ASEAN adalah perhimpunan negara-negara Asia Tenggara. ASEAN berdiri pada 8 Agustus 1967 di Bangkok, Thailand.' },
      { title: 'Negara tetangga', text: 'Indonesia berbatasan darat dengan Malaysia, Papua Nugini, dan Timor Leste. Dengan negara lain, Indonesia berbatasan laut.' },
      { title: 'Kerja sama', text: 'Negara ASEAN bekerja sama di bidang pendidikan, ekonomi, budaya, dan olahraga. Contohnya pertukaran pelajar.' },
    ],
    remember: 'Ibu kota Malaysia Kuala Lumpur, Thailand Bangkok, Filipina Manila, Singapura Singapura.',
    questions: [
      { question: 'ASEAN didirikan pada tahun ...', options: ['1945', '1967', '1998'], correct: 1, explanation: 'ASEAN berdiri pada 8 Agustus 1967.' },
      { question: 'Ibu kota Malaysia adalah ...', options: ['Kuala Lumpur', 'Bangkok', 'Manila'], correct: 0, explanation: 'Bangkok ibu kota Thailand dan Manila ibu kota Filipina.' },
      { question: 'Negara mana yang berbatasan darat dengan Indonesia?', options: ['Thailand', 'Singapura', 'Timor Leste'], correct: 2, explanation: 'Indonesia dan Timor Leste berbatasan darat di Pulau Timor.' },
      { question: 'Contoh kerja sama ASEAN di bidang pendidikan adalah ...', options: ['Pertukaran pelajar', 'Menutup sekolah', 'Melarang belajar bahasa lain'], correct: 0, explanation: 'Pertukaran pelajar membantu siswa saling mengenal budaya negara tetangga.' },
      { question: 'Deklarasi pendirian ASEAN ditandatangani di kota ...', options: ['Jakarta', 'Bangkok', 'Hanoi'], correct: 1, explanation: 'Karena itu disebut Deklarasi Bangkok.' },
    ],
  },
  ppkn: {
    id: 'ppkn',
    subject: 'PPKn',
    title: 'Hak, kewajiban, dan Pancasila',
    lead: 'Terapkan nilai Pancasila serta hak dan kewajiban di sekolah.',
    sticker: 'flag',
    tone: 'rose',
    cards: [
      { title: 'Hak', text: 'Hak adalah sesuatu yang boleh kita terima, misalnya mendapat pendidikan, perlindungan, dan waktu bermain.' },
      { title: 'Kewajiban', text: 'Kewajiban adalah sesuatu yang harus kita lakukan, misalnya menaati tata tertib sekolah dan menghormati orang lain.' },
      { title: 'Pancasila sehari-hari', text: 'Menghormati teman yang berbeda agama mencerminkan sila pertama. Musyawarah di kelas mencerminkan sila keempat.' },
    ],
    remember: 'Jalankan kewajiban dengan baik, dan hormati hak orang lain.',
    questions: [
      { question: 'Menghormati teman yang berbeda agama mencerminkan sila ke ...', options: ['Pertama', 'Ketiga', 'Kelima'], correct: 0, explanation: 'Sila pertama, Ketuhanan Yang Maha Esa, mengajarkan saling menghormati dalam beragama.' },
      { question: 'Memilih ketua kelas lewat musyawarah sesuai dengan sila ke ...', options: ['Kedua', 'Keempat', 'Kelima'], correct: 1, explanation: 'Sila keempat membahas musyawarah untuk mufakat.' },
      { question: 'Mana yang termasuk kewajiban siswa di sekolah?', options: ['Mendapat pelajaran', 'Menaati tata tertib sekolah', 'Bermain saat jam pelajaran'], correct: 1, explanation: 'Mendapat pelajaran adalah hak. Menaati tata tertib adalah kewajiban.' },
      { question: 'Hak anak yang harus dihormati semua orang adalah ...', options: ['Mendapat perlindungan dan pendidikan', 'Dipaksa bekerja', 'Dilarang bermain'], correct: 0, explanation: 'Setiap anak berhak dilindungi, bersekolah, dan bermain.' },
      { question: 'Usulanmu tidak dipilih saat musyawarah kelas. Sikap yang tepat adalah ...', options: ['Marah lalu keluar kelas', 'Menerima hasilnya dengan lapang dada', 'Mengejek teman yang usulannya dipilih'], correct: 1, explanation: 'Hasil musyawarah dihormati bersama, walaupun berbeda dengan usulan kita.' },
    ],
  },
  'keamanan-digital': {
    id: 'keamanan-digital',
    subject: 'Keamanan digital',
    title: 'Menjaga informasi pribadi',
    lead: 'Kenali informasi pribadi dan langkah aman saat memakai internet.',
    sticker: 'shield',
    tone: 'sky',
    cards: [
      { title: 'Informasi pribadi', text: 'Hal yang membantu orang mengenal atau menemukanmu: nama lengkap, alamat rumah, nomor telepon, dan kata sandi.' },
      { title: 'Jaga kata sandi', text: 'Jangan bagikan kata sandi atau PIN, bahkan kepada teman.' },
      { title: 'Boleh berhenti membalas', text: 'Kalau orang di internet meminta informasi pribadi atau membuatmu tidak nyaman, berhenti membalas dan cerita ke orang dewasa tepercaya.' },
    ],
    example: { title: 'Contoh fiktif', text: 'Seseorang dalam permainan meminta alamat rumah Rani. Rani tidak memberikannya dan bertanya kepada guru yang ia percaya.' },
    remember: 'Ragu? Tanya dulu ke orang tua, wali, atau guru.',
    questions: [
      {
        question: 'Informasi mana yang perlu kamu jaga?',
        options: ['Warna kesukaan', 'Alamat rumah', 'Mata pelajaran kesukaan'],
        correct: 1,
        explanation: 'Alamat rumah dapat membantu orang menemukanmu, jadi jangan bagikan sembarangan.',
      },
      {
        question: 'Seseorang dalam permainan meminta kata sandimu. Apa yang sebaiknya kamu lakukan?',
        options: ['Memberikannya agar cepat selesai', 'Menuliskannya di obrolan permainan', 'Tidak memberikannya dan meminta bantuan orang dewasa tepercaya'],
        correct: 2,
        explanation: 'Kata sandi harus dijaga. Kamu boleh meminta bantuan orang dewasa tepercaya.',
      },
      {
        question: 'Apa yang bisa kamu lakukan jika permintaan di internet membuatmu tidak nyaman?',
        options: ['Berhenti membalas dan bercerita kepada orang dewasa tepercaya', 'Mengirim alamat rumah', 'Terus membalas meskipun tidak nyaman'],
        correct: 0,
        explanation: 'Kamu boleh berhenti membalas dan meminta bantuan orang dewasa yang kamu percaya.',
      },
    ],
  },
  pertemanan: {
    id: 'pertemanan',
    subject: 'Pertemanan',
    title: 'Berteman dengan baik',
    lead: 'Kenali perundungan dan cara meminta bantuan dengan aman.',
    sticker: 'hearts',
    tone: 'rose',
    cards: [
      { title: 'Apa itu perundungan?', text: 'Menyakiti atau merendahkan secara berulang, saat orang yang mengalaminya sulit membela diri. Bisa berupa ejekan, pengucilan, atau pesan yang menyakitkan.' },
      { title: 'Kalau kamu mengalaminya', text: 'Itu bukan salahmu. Menjauh jika aman, lalu cerita ke orang dewasa tepercaya. Kalau belum dibantu, cari orang dewasa lain.' },
      { title: 'Kalau kamu melihatnya', text: 'Jangan ikut mengejek atau menyebarkan. Temani temanmu jika aman, lalu minta bantuan orang dewasa.' },
    ],
    remember: 'Kamu tidak harus menyelesaikannya sendirian.',
    questions: [
      { question: 'Apa yang bisa menjadi tanda perundungan?', options: ['Ejekan berulang kepada teman yang sulit membela diri', 'Dua teman berbeda pendapat sekali', 'Bergiliran memilih permainan'], correct: 0, explanation: 'Ejekan berulang dan sulit membela diri bisa menjadi tanda perundungan.' },
      { question: 'Apa yang dapat kamu lakukan saat melihat teman diejek berulang kali?', options: ['Ikut mengejek agar diterima', 'Temani jika aman dan minta bantuan orang dewasa', 'Sebarkan cerita itu ke banyak orang'], correct: 1, explanation: 'Temani jika aman dan minta bantuan orang dewasa tepercaya.' },
      { question: 'Jika orang dewasa pertama belum membantu, apa yang bisa dilakukan?', options: ['Membalas dengan kekerasan', 'Berhenti mencari bantuan', 'Ceritakan kepada orang dewasa tepercaya lainnya'], correct: 2, explanation: 'Cari orang dewasa tepercaya lainnya sampai mendapat bantuan.' },
    ],
  },
  // Kelas 1–2 (migration 26). Short sentences, three questions. Prototype draft for teacher review.
  berhitung: {
    id: 'berhitung',
    subject: 'Matematika',
    title: 'Penjumlahan dan pengurangan',
    lead: 'Menambah dan mengurangi bilangan sampai 20.',
    sticker: 'calc',
    tone: 'sun',
    cards: [
      { title: 'Menambah', text: 'Menambah artinya jadi lebih banyak. 2 + 3 = 5.' },
      { title: 'Mengurangi', text: 'Mengurangi artinya jadi lebih sedikit. 5 − 2 = 3.' },
      { title: 'Pakai jari', text: 'Boleh menghitung dengan jari atau gambar titik.' },
    ],
    example: { title: 'Contoh', text: 'Ada 4 kelereng. Dapat 2 lagi. Sekarang 4 + 2 = 6 kelereng.' },
    remember: 'Hitung pelan-pelan. Salah itu tidak apa-apa.',
    questions: [
      { question: '3 + 4 = ?', options: ['7', '6', '8'], correct: 0, explanation: '3 ditambah 4 sama dengan 7.' },
      { question: '10 − 2 = ?', options: ['12', '8', '9'], correct: 1, explanation: '10 dikurangi 2 sama dengan 8.' },
      { question: 'Ada 5 apel. Ibu memberi 5 apel lagi. Berapa semuanya?', options: ['9', '11', '10'], correct: 2, explanation: '5 + 5 = 10 apel.' },
    ],
  },
  membaca: {
    id: 'membaca',
    subject: 'Bahasa Indonesia',
    title: 'Huruf dan suku kata',
    lead: 'Mengenal huruf awal dan suku kata.',
    sticker: 'abc',
    tone: 'lilac',
    cards: [
      { title: 'Huruf awal', text: 'Kata "bola" dimulai dengan huruf b.' },
      { title: 'Suku kata', text: 'Kata bisa dipotong. bo-la, ma-ta, ru-mah.' },
      { title: 'Gabungkan', text: 'Suku kata digabung jadi kata. ku + da = kuda.' },
    ],
    remember: 'Baca pelan-pelan sambil menunjuk hurufnya.',
    questions: [
      { question: 'Kata "bola" dipotong menjadi…', options: ['b-ola', 'bo-la', 'bol-a'], correct: 1, explanation: 'bola = bo-la.' },
      { question: 'Huruf pertama kata "ikan" adalah…', options: ['k', 'n', 'i'], correct: 2, explanation: 'ikan dimulai dengan huruf i.' },
      { question: 'ru + mah menjadi…', options: ['rumah', 'mahru', 'rumi'], correct: 0, explanation: 'ru + mah = rumah.' },
    ],
  },
  tubuhku: {
    id: 'tubuhku',
    subject: 'Aman dan sehat',
    title: 'Tubuhku milikku',
    lead: 'Tubuhmu milikmu. Kamu boleh bilang tidak.',
    sticker: 'shield',
    tone: 'sky',
    cards: [
      { title: 'Bagian pribadi', text: 'Bagian tubuh yang tertutup pakaian dalam adalah bagian pribadi.' },
      { title: 'Boleh bilang tidak', text: 'Kalau sentuhan membuatmu tidak nyaman, bilang "Tidak!" lalu pergi.' },
      { title: 'Cerita ke orang dewasa', text: 'Rahasia yang membuatmu takut boleh diceritakan ke orang dewasa tepercaya.' },
    ],
    remember: 'Itu bukan salahmu. Cerita ke orang dewasa tepercaya.',
    questions: [
      { question: 'Ada sentuhan yang membuatmu tidak nyaman. Apa yang kamu lakukan?', options: ['Diam saja', 'Bilang "Tidak!" lalu pergi', 'Tertawa saja'], correct: 1, explanation: 'Kamu boleh bilang "Tidak!" lalu pergi dan cerita ke orang dewasa tepercaya.' },
      { question: 'Bagian tubuh yang tertutup pakaian dalam disebut…', options: ['Bagian pribadi', 'Bagian bermain', 'Bagian umum'], correct: 0, explanation: 'Itu bagian pribadi. Tidak boleh dilihat atau disentuh sembarangan.' },
      { question: 'Ada yang menyuruhmu merahasiakan hal yang membuatmu takut. Apa yang kamu lakukan?', options: ['Simpan sendiri', 'Lupakan saja', 'Cerita ke orang dewasa tepercaya'], correct: 2, explanation: 'Rahasia yang membuat takut boleh dan perlu diceritakan.' },
    ],
  },
  berbagi: {
    id: 'berbagi',
    subject: 'Berteman',
    title: 'Berbagi dan bergiliran',
    lead: 'Bermain bersama dengan adil dan baik.',
    sticker: 'hearts',
    tone: 'rose',
    cards: [
      { title: 'Bergiliran', text: 'Main ayunan gantian. Semua dapat giliran.' },
      { title: 'Peduli', text: 'Kalau teman jatuh, tanyakan keadaannya dan panggil guru.' },
      { title: 'Minta bantuan', text: 'Kalau ada yang terus mengejek, cerita ke guru atau orang tua.' },
    ],
    remember: 'Teman yang baik saling menolong.',
    questions: [
      { question: 'Temanmu belum dapat giliran main ayunan. Apa yang kamu lakukan?', options: ['Gantian bermain', 'Main terus sendiri', 'Menyuruhnya pergi'], correct: 0, explanation: 'Gantian bermain itu adil.' },
      { question: 'Temanmu jatuh dan menangis. Apa yang kamu lakukan?', options: ['Menertawakannya', 'Tanya keadaannya dan panggil guru', 'Pergi saja'], correct: 1, explanation: 'Tanyakan keadaannya dan panggil orang dewasa.' },
      { question: 'Ada teman yang terus mengejekmu. Kamu bisa…', options: ['Mengejek balik', 'Sedih sendirian', 'Cerita ke guru atau orang tua'], correct: 2, explanation: 'Cerita ke orang dewasa tepercaya supaya kamu dibantu.' },
    ],
  },
  // Kelas 3–4 (migration 26). Prototype draft for teacher review.
  perkalian: {
    id: 'perkalian',
    subject: 'Matematika',
    title: 'Perkalian dasar',
    lead: 'Perkalian adalah penjumlahan berulang.',
    sticker: 'calc',
    tone: 'sun',
    cards: [
      { title: 'Penjumlahan berulang', text: '3 × 4 artinya 4 + 4 + 4 = 12.' },
      { title: 'Boleh ditukar', text: '3 × 4 hasilnya sama dengan 4 × 3, yaitu 12.' },
      { title: 'Soal cerita', text: 'Cari berapa kelompok dan berapa isi tiap kelompok, lalu kalikan.' },
    ],
    example: { title: 'Contoh fiktif', text: 'Ada 2 piring, tiap piring berisi 5 kue. Jumlah kue = 2 × 5 = 10.' },
    remember: 'Kelompok × isi tiap kelompok = jumlah semuanya.',
    questions: [
      { question: '4 × 3 = ?', options: ['7', '12', '14'], correct: 1, explanation: '4 × 3 = 3 + 3 + 3 + 3 = 12.' },
      { question: '6 × 5 = ?', options: ['30', '35', '11'], correct: 0, explanation: '6 × 5 = 30.' },
      { question: 'Ada 3 kotak. Tiap kotak berisi 8 pensil. Berapa semua pensil?', options: ['11', '32', '24'], correct: 2, explanation: '3 × 8 = 24 pensil.' },
      { question: '7 × 7 = ?', options: ['49', '14', '42'], correct: 0, explanation: '7 × 7 = 49.' },
    ],
  },
  cerita: {
    id: 'cerita',
    subject: 'Bahasa Indonesia',
    title: 'Membaca cerita pendek',
    lead: 'Temukan tokoh, tempat, dan pesan dalam cerita.',
    sticker: 'book',
    tone: 'lilac',
    cards: [
      { title: 'Tokoh', text: 'Tokoh adalah orang atau hewan yang ada di cerita.' },
      { title: 'Latar', text: 'Latar adalah tempat dan waktu cerita terjadi.' },
      { title: 'Pesan', text: 'Pesan adalah hal baik yang bisa kita pelajari dari cerita.' },
    ],
    example: { title: 'Cerita fiktif: Dompet di halaman', text: 'Dina menemukan dompet di halaman sekolah. Ia membawanya ke ruang guru. Esok harinya, Bu Rina berterima kasih karena dompetnya kembali.' },
    remember: 'Baca ceritanya dulu, lalu jawab soalnya.',
    quizIntro: { title: 'Cerita fiktif: Dompet di halaman', text: 'Dina menemukan dompet di halaman sekolah. Ia membawanya ke ruang guru. Esok harinya, Bu Rina berterima kasih karena dompetnya kembali.' },
    questions: [
      { question: 'Siapa yang menemukan dompet?', options: ['Bu Rina', 'Dina', 'Penjaga sekolah'], correct: 1, explanation: 'Dina yang menemukan dompet.' },
      { question: 'Di mana dompet ditemukan?', options: ['Di halaman sekolah', 'Di pasar', 'Di rumah Dina'], correct: 0, explanation: 'Dompet ditemukan di halaman sekolah.' },
      { question: 'Sifat Dina dalam cerita adalah…', options: ['Sombong', 'Malas', 'Jujur'], correct: 2, explanation: 'Dina jujur karena mengembalikan dompet.' },
      { question: 'Apa pesan cerita itu?', options: ['Simpan barang temuan', 'Kembalikan barang yang bukan milik kita', 'Barang temuan boleh dijual'], correct: 1, explanation: 'Barang yang bukan milik kita perlu dikembalikan.' },
    ],
  },
  'wujud-benda': {
    id: 'wujud-benda',
    subject: 'IPA',
    title: 'Wujud benda',
    lead: 'Benda bisa padat, cair, atau gas, dan bisa berubah wujud.',
    sticker: 'leaf',
    tone: 'mint',
    cards: [
      { title: 'Padat', text: 'Bentuknya tetap. Contoh: batu, buku, es batu.' },
      { title: 'Cair', text: 'Bentuknya mengikuti wadah. Contoh: air, susu, minyak.' },
      { title: 'Gas', text: 'Mengisi seluruh ruang dan sering tidak terlihat. Contoh: udara di balon.' },
    ],
    example: { title: 'Berubah wujud', text: 'Es batu yang dibiarkan di luar kulkas akan mencair menjadi air.' },
    remember: 'Padat tetap, cair mengikuti wadah, gas memenuhi ruang.',
    questions: [
      { question: 'Batu termasuk benda…', options: ['Cair', 'Padat', 'Gas'], correct: 1, explanation: 'Batu bentuknya tetap, jadi padat.' },
      { question: 'Air di dalam gelas termasuk benda…', options: ['Cair', 'Padat', 'Gas'], correct: 0, explanation: 'Air mengikuti bentuk gelas, jadi cair.' },
      { question: 'Es batu dibiarkan di luar kulkas akan…', options: ['Membeku', 'Menjadi batu', 'Mencair'], correct: 2, explanation: 'Es batu mencair menjadi air.' },
      { question: 'Udara di dalam balon termasuk benda…', options: ['Padat', 'Cair', 'Gas'], correct: 2, explanation: 'Udara adalah gas.' },
    ],
  },
};

export const subjectOrder: QuizId[] = ['berhitung', 'membaca', 'perkalian', 'cerita', 'wujud-benda', 'matematika', 'bahasa-indonesia', 'ipa', 'ips', 'ppkn'];
export const specialOrder: QuizId[] = ['tubuhku', 'berbagi', 'keamanan-digital', 'pertemanan'];

// Practice-only card game. Nothing is sent to the server.
export const safetyCards: { text: string; safe: boolean; why: string }[] = [
  { text: 'Teman sekelas mengajakmu main bola di lapangan sekolah saat istirahat.', safe: true, why: 'Bermain bersama di tempat terbuka dan diketahui guru itu aman.' },
  { text: 'Orang yang baru kamu kenal di gim online meminta alamat rumahmu.', safe: false, why: 'Alamat rumah adalah informasi pribadi. Jangan berikan dan cerita ke orang dewasa tepercaya.' },
  { text: 'Kakak kelas memintamu merahasiakan sesuatu yang membuatmu takut.', safe: false, why: 'Rahasia yang membuatmu takut atau tidak nyaman boleh dan perlu diceritakan ke orang dewasa tepercaya.' },
  { text: 'Kamu memakai nama samaran, bukan nama lengkap, di aplikasi belajar.', safe: true, why: 'Nama samaran membantu menjaga informasi pribadimu.' },
  { text: 'Ada pesan: “Kamu menang hadiah! Kirim PIN-mu untuk mengambilnya.”', safe: false, why: 'Tidak ada hadiah yang butuh PIN. Jangan balas dan tunjukkan ke orang tua atau guru.' },
  { text: 'Kamu bercerita ke wali kelas karena temanmu terus diejek.', safe: true, why: 'Meminta bantuan orang dewasa adalah langkah yang berani dan tepat.' },
  { text: 'Seseorang mengajakmu bertemu diam-diam tanpa memberi tahu orang tua.', safe: false, why: 'Ajakan bertemu diam-diam tidak aman. Selalu beri tahu orang tua atau wali.' },
  { text: 'Kamu menolak meminjamkan PIN akunmu ke sahabatmu.', safe: true, why: 'PIN hanya untukmu, bahkan sahabat tidak perlu tahu.' },
];
