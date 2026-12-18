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
    lead: 'Kenali informasi pribadi dan cara menjaganya saat memakai internet.',
    sticker: 'shield',
    tone: 'sky',
    cards: [
      { title: 'Informasi pribadi', text: 'Hal yang membantu orang mengenal atau menemukanmu: nama lengkap, alamat rumah, nama sekolah, nomor telepon, foto berseragam, dan kata sandi.' },
      { title: 'Kata sandi yang kuat', text: 'Gabungkan beberapa kata yang hanya kamu ingat, jangan pakai tanggal lahir. Jangan bagikan kata sandi atau PIN, bahkan kepada sahabat.' },
      { title: 'Boleh berhenti membalas', text: 'Kalau orang di internet meminta informasi pribadi atau membuatmu tidak nyaman, berhenti membalas. Kamu tidak harus sopan kepada orang yang membuatmu takut. Cerita ke orang dewasa tepercaya.' },
    ],
    example: { title: 'Contoh fiktif', text: 'Seseorang dalam permainan meminta alamat rumah Rani. Rani tidak memberikannya dan bertanya kepada guru yang ia percaya.' },
    remember: 'Ragu? Jangan kirim dulu. Tanya orang tua, wali, atau guru.',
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
      { title: 'Apa itu perundungan?', text: 'Menyakiti atau merendahkan secara berulang, saat orang yang mengalaminya sulit membela diri. Bisa berupa ejekan, pengucilan, dorongan, atau pesan yang menyakitkan.' },
      { title: 'Kalau kamu mengalaminya', text: 'Itu bukan salahmu dan kamu tidak lemah. Menjauh jika aman, lalu cerita ke orang dewasa tepercaya. Kalau belum dibantu, cari orang dewasa lain.' },
      { title: 'Kalau kamu melihatnya', text: 'Jangan ikut mengejek atau menyebarkan. Temani temanmu jika aman, lalu minta bantuan orang dewasa.' },
    ],
    example: { title: 'Cerita fiktif', text: 'Setiap istirahat, Gita tidak diajak bermain dan diejek. Gita bercerita ke wali kelas. Teman-teman sekelas juga diajak membuat kesepakatan bermain bersama.' },
    remember: 'Kamu tidak harus menyelesaikannya sendirian.',
    questions: [
      { question: 'Apa yang bisa menjadi tanda perundungan?', options: ['Ejekan berulang kepada teman yang sulit membela diri', 'Dua teman berbeda pendapat sekali', 'Bergiliran memilih permainan'], correct: 0, explanation: 'Ejekan berulang dan sulit membela diri bisa menjadi tanda perundungan.' },
      { question: 'Apa yang dapat kamu lakukan saat melihat teman diejek berulang kali?', options: ['Ikut mengejek agar diterima', 'Temani jika aman dan minta bantuan orang dewasa', 'Sebarkan cerita itu ke banyak orang'], correct: 1, explanation: 'Temani jika aman dan minta bantuan orang dewasa tepercaya.' },
      { question: 'Jika orang dewasa pertama belum membantu, apa yang bisa dilakukan?', options: ['Membalas dengan kekerasan', 'Berhenti mencari bantuan', 'Ceritakan kepada orang dewasa tepercaya lainnya'], correct: 2, explanation: 'Cari orang dewasa tepercaya lainnya sampai mendapat bantuan.' },
    ],
  },
  // Kelas 1 and 2 (migration 26, one grade each since migration 36). Short sentences. Prototype draft for teacher review.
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
    lead: 'Tubuhmu milikmu. Kamu boleh bilang tidak, bahkan kepada orang yang kamu kenal.',
    sticker: 'shield',
    tone: 'sky',
    cards: [
      { title: 'Bagian pribadi', text: 'Bagian tubuh yang tertutup baju renang atau pakaian dalam adalah bagian pribadi. Tidak boleh dilihat, difoto, atau disentuh sembarangan.' },
      { title: 'Tidak! Pergi! Cerita!', text: 'Kalau sentuhan membuatmu tidak nyaman, bilang "Tidak!" dengan keras, pergi ke tempat ramai, lalu cerita.' },
      { title: 'Cerita ke orang dewasa', text: 'Ceritakan ke orang dewasa yang kamu percaya. Kalau belum didengar, cerita lagi ke orang lain.' },
    ],
    example: { title: 'Pengecualian yang aman', text: 'Dokter boleh memeriksa tubuhmu kalau ada orang tua atau wali yang menemani, dan kamu diberi tahu alasannya.' },
    remember: 'Itu tidak pernah salahmu. Kamu berhak merasa aman.',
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
    lead: 'Bermain bersama dengan adil, baik, dan saling menjaga.',
    sticker: 'hearts',
    tone: 'rose',
    cards: [
      { title: 'Bergiliran', text: 'Main ayunan gantian. Kalau semua dapat giliran, bermain jadi lebih seru.' },
      { title: 'Peduli', text: 'Kalau teman jatuh atau sedih, tanyakan keadaannya dan panggil guru.' },
      { title: 'Ejekan bukan candaan', text: 'Candaan membuat semua tertawa. Kalau ada yang terus mengejek sampai kamu sedih, cerita ke guru atau orang tua.' },
    ],
    example: { title: 'Cerita fiktif', text: 'Uli dan Beni sama-sama ingin main ayunan. Mereka hitung sampai 20 bergantian. Keduanya senang.' },
    remember: 'Teman yang baik saling menolong dan saling menjaga.',
    questions: [
      { question: 'Temanmu belum dapat giliran main ayunan. Apa yang kamu lakukan?', options: ['Gantian bermain', 'Main terus sendiri', 'Menyuruhnya pergi'], correct: 0, explanation: 'Gantian bermain itu adil.' },
      { question: 'Temanmu jatuh dan menangis. Apa yang kamu lakukan?', options: ['Menertawakannya', 'Tanya keadaannya dan panggil guru', 'Pergi saja'], correct: 1, explanation: 'Tanyakan keadaannya dan panggil orang dewasa.' },
      { question: 'Ada teman yang terus mengejekmu. Kamu bisa…', options: ['Mengejek balik', 'Sedih sendirian', 'Cerita ke guru atau orang tua'], correct: 2, explanation: 'Cerita ke orang dewasa tepercaya supaya kamu dibantu.' },
    ],
  },
  // Kelas 3 (migration 26, one grade since migration 36). Prototype draft for teacher review.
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

  // ---- Kelas 1 (migration 36). Very short sentences, three questions. ----
  'panca-indra': {
    id: 'panca-indra',
    subject: 'IPA',
    title: 'Panca indraku',
    lead: 'Kita punya lima indra untuk mengenal dunia.',
    sticker: 'leaf',
    tone: 'mint',
    cards: [
      { title: 'Lima indra', text: 'Mata untuk melihat. Telinga untuk mendengar. Hidung untuk mencium bau.' },
      { title: 'Masih ada dua', text: 'Lidah untuk merasakan manis, asin, dan asam. Kulit untuk merasakan halus, kasar, panas, dan dingin.' },
      { title: 'Rawat indramu', text: 'Jangan menatap matahari. Jangan memasukkan benda ke telinga atau hidung.' },
    ],
    example: { title: 'Coba sekarang', text: 'Pejamkan mata. Suara apa yang kamu dengar? Itu tandanya telingamu sedang bekerja.' },
    remember: 'Mata, telinga, hidung, lidah, kulit. Semuanya perlu dirawat.',
    questions: [
      { question: 'Kita melihat dengan…', options: ['Telinga', 'Mata', 'Hidung'], correct: 1, explanation: 'Mata adalah indra penglihat.' },
      { question: 'Rasa manis permen dikenali oleh…', options: ['Lidah', 'Kulit', 'Mata'], correct: 0, explanation: 'Lidah adalah indra pengecap.' },
      { question: 'Bunyi bel sekolah kita dengar dengan…', options: ['Hidung', 'Lidah', 'Telinga'], correct: 2, explanation: 'Telinga adalah indra pendengar.' },
    ],
  },
  perasaanku: {
    id: 'perasaanku',
    subject: 'Aman dan sehat',
    title: 'Mengenali perasaanku',
    lead: 'Senang, sedih, marah, takut. Semua perasaan itu boleh.',
    sticker: 'hearts',
    tone: 'peach',
    cards: [
      { title: 'Semua perasaan boleh', text: 'Kadang kita senang, kadang sedih, marah, atau takut. Itu wajar. Kamu tetap anak baik.' },
      { title: 'Tarik napas pelan', text: 'Saat marah atau takut, tarik napas pelan sambil hitung 1, 2, 3, 4. Lalu embuskan pelan-pelan.' },
      { title: 'Ceritakan', text: 'Bilang perasaanmu ke orang dewasa yang kamu percaya: "Aku sedang sedih." Hatimu bisa lebih ringan.' },
    ],
    example: { title: 'Cerita fiktif', text: 'Mainan Tio rusak. Tio marah dan ingin melempar barang. Tio menarik napas pelan, lalu bilang ke Ibu, "Aku kesal." Ibu memeluknya.' },
    remember: 'Perasaanmu penting. Kamu boleh bercerita kapan saja.',
    questions: [
      { question: 'Kamu merasa sedih. Bolehkah?', options: ['Boleh, semua perasaan boleh', 'Tidak boleh', 'Harus disembunyikan'], correct: 0, explanation: 'Sedih itu wajar. Kamu boleh merasakannya dan menceritakannya.' },
      { question: 'Saat marah, apa yang bisa kamu lakukan dulu?', options: ['Memukul teman', 'Tarik napas pelan-pelan', 'Melempar barang'], correct: 1, explanation: 'Tarik napas pelan membantu tubuhmu tenang dulu.' },
      { question: 'Kamu merasa takut terus. Siapa yang bisa kamu ajak cerita?', options: ['Orang dewasa yang kamu percaya', 'Tidak perlu cerita ke siapa pun', 'Orang asing di jalan'], correct: 0, explanation: 'Orang dewasa tepercaya bisa membantumu merasa aman.' },
    ],
  },

  // ---- Kelas 2 (migration 36). ----
  'nilai-tempat': {
    id: 'nilai-tempat',
    subject: 'Matematika',
    title: 'Puluhan dan satuan',
    lead: 'Mengenal bilangan sampai 100 lewat puluhan dan satuan.',
    sticker: 'calc',
    tone: 'sun',
    cards: [
      { title: 'Puluhan dan satuan', text: '34 terdiri dari 3 puluhan dan 4 satuan. 3 puluhan = 30, jadi 30 + 4 = 34.' },
      { title: 'Membandingkan', text: 'Lihat angka puluhan dulu. 52 lebih besar dari 48 karena 5 puluhan lebih banyak dari 4 puluhan.' },
      { title: 'Menjumlah puluhan', text: '20 + 30 sama dengan 2 puluhan + 3 puluhan = 5 puluhan = 50.' },
    ],
    example: { title: 'Contoh', text: 'Ada 2 ikat lidi isi 10 dan 5 lidi lepas. Jumlahnya 2 puluhan dan 5 satuan = 25 lidi.' },
    remember: 'Angka kiri puluhan, angka kanan satuan.',
    questions: [
      { question: 'Bilangan 47 terdiri dari…', options: ['4 puluhan dan 7 satuan', '7 puluhan dan 4 satuan', '47 puluhan'], correct: 0, explanation: '47 = 40 + 7, yaitu 4 puluhan dan 7 satuan.' },
      { question: 'Bilangan paling besar adalah…', options: ['38', '53', '29'], correct: 1, explanation: '53 punya 5 puluhan, paling banyak.' },
      { question: '20 + 30 = ?', options: ['23', '60', '50'], correct: 2, explanation: '2 puluhan + 3 puluhan = 5 puluhan = 50.' },
      { question: '6 puluhan dan 2 satuan adalah…', options: ['26', '62', '8'], correct: 1, explanation: '60 + 2 = 62.' },
    ],
  },
  kalimat: {
    id: 'kalimat',
    subject: 'Bahasa Indonesia',
    title: 'Kalimat dan tanda baca',
    lead: 'Menyusun kalimat dan memilih tanda baca yang tepat.',
    sticker: 'abc',
    tone: 'lilac',
    cards: [
      { title: 'Huruf kapital', text: 'Kalimat selalu diawali huruf kapital. Contoh: "Adik minum susu."' },
      { title: 'Tiga tanda baca', text: 'Titik (.) untuk memberi tahu. Tanda tanya (?) untuk bertanya. Tanda seru (!) untuk mengajak atau menyuruh.' },
      { title: 'Urutan kata', text: 'Siapa dulu, lalu melakukan apa. Contoh: "Kakak membaca buku."' },
    ],
    remember: 'Mulai dengan huruf kapital, akhiri dengan tanda baca.',
    questions: [
      { question: 'Kalimat diawali dengan…', options: ['Huruf kecil', 'Huruf kapital', 'Angka'], correct: 1, explanation: 'Awal kalimat memakai huruf kapital.' },
      { question: 'Tanda baca yang tepat untuk "Siapa namamu__"', options: ['?', '.', '!'], correct: 0, explanation: 'Kalimat bertanya diakhiri tanda tanya.' },
      { question: 'Susunan kalimat yang benar adalah…', options: ['Bola adik menendang', 'Menendang bola adik', 'Adik menendang bola'], correct: 2, explanation: 'Siapa (Adik), melakukan apa (menendang bola).' },
      { question: 'Tanda baca yang tepat untuk "Ayo, kita belajar bersama__"', options: ['?', '!', ','], correct: 1, explanation: 'Kalimat ajakan diakhiri tanda seru.' },
    ],
  },
  aturan: {
    id: 'aturan',
    subject: 'PPKn',
    title: 'Aturan di rumah dan sekolah',
    lead: 'Aturan membuat semua orang aman dan nyaman.',
    sticker: 'flag',
    tone: 'rose',
    cards: [
      { title: 'Di rumah', text: 'Merapikan mainan, membantu pekerjaan kecil, dan tidur tepat waktu.' },
      { title: 'Di sekolah', text: 'Datang tepat waktu, antre dengan tertib, dan membuang sampah di tempatnya.' },
      { title: 'Kalau lupa', text: 'Semua orang bisa lupa. Minta maaf, lalu perbaiki. Itu tanda anak bertanggung jawab.' },
    ],
    remember: 'Aturan dibuat untuk menjaga kita semua.',
    questions: [
      { question: 'Mengapa kita perlu aturan?', options: ['Supaya bisa dimarahi', 'Supaya tidak boleh bermain', 'Supaya semua aman dan nyaman'], correct: 2, explanation: 'Aturan menjaga semua orang tetap aman dan nyaman.' },
      { question: 'Contoh aturan di sekolah adalah…', options: ['Berebut saat jajan', 'Antre dengan tertib', 'Datang sesukanya'], correct: 1, explanation: 'Antre membuat semua dapat giliran.' },
      { question: 'Kamu lupa merapikan mainan. Sebaiknya…', options: ['Merapikannya sekarang', 'Menyalahkan adik', 'Pura-pura tidak tahu'], correct: 0, explanation: 'Memperbaiki kesalahan adalah sikap bertanggung jawab.' },
    ],
  },
  rahasia: {
    id: 'rahasia',
    subject: 'Aman dan sehat',
    title: 'Rahasia baik dan rahasia buruk',
    lead: 'Ada rahasia yang boleh disimpan, ada yang harus diceritakan.',
    sticker: 'lock',
    tone: 'sky',
    cards: [
      { title: 'Rahasia baik', text: 'Membuat orang senang dan nanti akan diceritakan juga. Contohnya kejutan ulang tahun.' },
      { title: 'Rahasia buruk', text: 'Membuatmu takut, sedih, atau bingung. Kadang ada yang bilang "Nanti kamu dimarahi." Rahasia seperti ini harus diceritakan.' },
      { title: 'Bercerita itu berani', text: 'Menceritakan rahasia buruk bukan mengadu. Kamu sedang menjaga dirimu. Kamu tidak salah.' },
    ],
    example: { title: 'Cerita fiktif', text: 'Seseorang meminta Bimo merahasiakan hal yang membuatnya takut. Bimo memilih bercerita ke ibunya. Ibu berterima kasih karena Bimo berani.' },
    remember: 'Rahasia yang membuatmu takut boleh dan perlu diceritakan.',
    questions: [
      { question: 'Kakak menyiapkan kejutan ulang tahun untuk Ayah. Rahasia ini…', options: ['Rahasia buruk', 'Rahasia baik, nanti juga diceritakan', 'Harus disimpan selamanya'], correct: 1, explanation: 'Kejutan membuat orang senang dan nanti akan diketahui. Itu rahasia baik.' },
      { question: 'Ada yang bilang, "Jangan cerita ke siapa pun, nanti kamu dimarahi." Kamu merasa takut. Apa yang kamu lakukan?', options: ['Cerita ke orang dewasa yang kamu percaya', 'Simpan sendiri', 'Menangis diam-diam'], correct: 0, explanation: 'Rahasia yang membuatmu takut perlu diceritakan ke orang dewasa tepercaya.' },
      { question: 'Menceritakan rahasia yang membuatmu takut itu…', options: ['Mengadu dan tidak baik', 'Membuatmu nakal', 'Berani dan benar'], correct: 2, explanation: 'Bercerita adalah cara berani untuk menjaga dirimu.' },
    ],
  },

  // ---- Kelas 3 (migration 36). ----
  'minta-tolong': {
    id: 'minta-tolong',
    subject: 'Aman dan sehat',
    title: 'Orang dewasa tepercaya',
    lead: 'Kenali siapa saja yang bisa kamu mintai tolong.',
    sticker: 'users',
    tone: 'peach',
    cards: [
      { title: 'Siapa mereka?', text: 'Orang dewasa yang mendengarkanmu, menjagamu, dan tidak memintamu menyimpan rahasia buruk. Misalnya orang tua, wali, guru, atau kakak yang sudah dewasa.' },
      { title: 'Lingkaran aman', text: 'Pilih paling sedikit tiga orang dewasa tepercaya: di rumah, di sekolah, dan satu lagi. Hafalkan siapa saja mereka.' },
      { title: 'Cara memulai', text: 'Kamu bisa bilang, "Aku mau cerita sesuatu yang penting." Kalau belum didengar, cerita ke orang lain di lingkaranmu.' },
    ],
    example: { title: 'Cerita fiktif', text: 'Lala cerita ke kakaknya, tapi kakaknya sedang sibuk. Lala tidak menyerah. Ia cerita ke wali kelasnya, dan wali kelasnya mendengarkan.' },
    remember: 'Kamu tidak harus menghadapi masalah sendirian.',
    questions: [
      { question: 'Orang dewasa tepercaya adalah orang yang…', options: ['Mendengarkan dan menjagamu', 'Menyuruhmu menyimpan rahasia yang menakutkan', 'Baru kamu kenal di jalan'], correct: 0, explanation: 'Orang dewasa tepercaya mendengarkan dan menjagamu.' },
      { question: 'Kamu sudah cerita ke satu orang dewasa, tapi belum dibantu. Sebaiknya…', options: ['Berhenti bercerita', 'Cerita ke orang dewasa tepercaya lainnya', 'Menyelesaikannya sendiri'], correct: 1, explanation: 'Terus cari bantuan sampai ada yang mendengarkan.' },
      { question: 'Kalimat pembuka yang bisa kamu pakai adalah…', options: ['"Lupakan saja."', '"Aku nakal."', '"Aku mau cerita sesuatu yang penting."'], correct: 2, explanation: 'Kalimat ini membantu orang dewasa tahu bahwa ceritamu penting.' },
      { question: 'Berapa orang sebaiknya ada di lingkaran amanmu?', options: ['Tidak perlu ada', 'Paling sedikit tiga orang', 'Hanya satu teman sekelas'], correct: 1, explanation: 'Dengan tiga orang atau lebih, selalu ada yang bisa kamu datangi.' },
    ],
  },
  'aman-online': {
    id: 'aman-online',
    subject: 'Keamanan digital',
    title: 'Aman main gim online',
    lead: 'Main gim tetap seru kalau kamu tahu cara menjaga diri.',
    sticker: 'game',
    tone: 'sky',
    cards: [
      { title: 'Pakai nama samaran', text: 'Jangan pakai nama lengkap, nama sekolah, atau alamat. Pilih nama seperti "BintangBiru".' },
      { title: 'Hati-hati hadiah gratis', text: 'Koin atau hadiah gratis dari orang yang tidak kamu kenal bisa jadi jebakan untuk mencuri akunmu.' },
      { title: 'Ada pesan aneh?', text: 'Berhenti membalas, tunjukkan ke orang dewasa tepercaya, lalu blokir dan laporkan bersama mereka.' },
    ],
    example: { title: 'Contoh fiktif', text: 'Seseorang di gim menawarkan 1.000 koin kalau Raka mengirim kata sandinya. Raka menolak dan memberi tahu ayahnya.' },
    remember: 'Kata sandi dan data pribadi hanya untukmu.',
    questions: [
      { question: 'Pemain lain berjanji memberi koin gratis kalau kamu mengirim kata sandi. Kamu…', options: ['Mengirimnya saja', 'Menolak dan memberi tahu orang dewasa', 'Mengirim kata sandi temanmu'], correct: 1, explanation: 'Kata sandi tidak boleh dibagikan. Tawaran itu bisa jebakan.' },
      { question: 'Nama yang aman untuk gim adalah…', options: ['Nama samaran, misalnya "BintangBiru"', 'Nama lengkap dan kelasmu', 'Nama sekolah dan alamatmu'], correct: 0, explanation: 'Nama samaran membuat orang asing tidak tahu siapa dan di mana kamu.' },
      { question: 'Ada pesan di gim yang membuatmu tidak nyaman. Apa langkahmu?', options: ['Membalas dengan marah', 'Merahasiakannya', 'Berhenti membalas, lalu tunjukkan ke orang dewasa'], correct: 2, explanation: 'Berhenti membalas dan minta bantuan orang dewasa tepercaya.' },
    ],
  },

  // ---- Kelas 4 (migration 36). ----
  pembagian: {
    id: 'pembagian',
    subject: 'Matematika',
    title: 'Pembagian dasar',
    lead: 'Pembagian artinya membagi sama banyak.',
    sticker: 'calc',
    tone: 'sun',
    cards: [
      { title: 'Membagi rata', text: '12 : 3 artinya 12 benda dibagi rata ke 3 kelompok. Tiap kelompok dapat 4.' },
      { title: 'Kebalikan perkalian', text: 'Karena 4 × 3 = 12, maka 12 : 3 = 4. Hafal perkalian membuat pembagian jadi mudah.' },
      { title: 'Soal cerita', text: 'Cari jumlah semuanya dan banyak kelompoknya, lalu bagi.' },
    ],
    example: { title: 'Contoh fiktif', text: '15 kue dibagi rata ke 5 piring. Tiap piring berisi 15 : 5 = 3 kue.' },
    remember: 'Jumlah semua : banyak kelompok = isi tiap kelompok.',
    questions: [
      { question: '20 : 4 = ?', options: ['5', '4', '16'], correct: 0, explanation: 'Karena 5 × 4 = 20, maka 20 : 4 = 5.' },
      { question: '18 kelereng dibagi rata untuk 3 anak. Tiap anak mendapat…', options: ['15', '6', '9'], correct: 1, explanation: '18 : 3 = 6 kelereng.' },
      { question: 'Karena 7 × 6 = 42, maka 42 : 6 = …', options: ['6', '36', '7'], correct: 2, explanation: 'Pembagian adalah kebalikan perkalian, jadi 42 : 6 = 7.' },
      { question: '36 : 9 = ?', options: ['3', '4', '27'], correct: 1, explanation: 'Karena 4 × 9 = 36, maka 36 : 9 = 4.' },
    ],
  },
  sinonim: {
    id: 'sinonim',
    subject: 'Bahasa Indonesia',
    title: 'Sinonim dan antonim',
    lead: 'Kata yang artinya mirip dan kata yang artinya berlawanan.',
    sticker: 'abc',
    tone: 'lilac',
    cards: [
      { title: 'Sinonim', text: 'Kata yang artinya sama atau mirip. Contoh: pandai = pintar, gembira = senang.' },
      { title: 'Antonim', text: 'Kata yang artinya berlawanan. Contoh: besar ↔ kecil, cepat ↔ lambat.' },
      { title: 'Untuk apa?', text: 'Dengan banyak pilihan kata, tulisanmu jadi lebih jelas dan tidak membosankan.' },
    ],
    remember: 'Sinonim itu mirip, antonim itu lawan.',
    questions: [
      { question: 'Sinonim kata "gembira" adalah…', options: ['Sedih', 'Senang', 'Marah'], correct: 1, explanation: 'Gembira dan senang artinya mirip.' },
      { question: 'Antonim kata "tinggi" adalah…', options: ['Rendah', 'Panjang', 'Besar'], correct: 0, explanation: 'Lawan dari tinggi adalah rendah.' },
      { question: 'Kata "cepat" dan "lambat" adalah…', options: ['Sinonim', 'Kata yang sama', 'Antonim'], correct: 2, explanation: 'Artinya berlawanan, jadi antonim.' },
    ],
  },
  gaya: {
    id: 'gaya',
    subject: 'IPA',
    title: 'Gaya dan gerak',
    lead: 'Dorongan dan tarikan bisa membuat benda bergerak.',
    sticker: 'target',
    tone: 'mint',
    cards: [
      { title: 'Apa itu gaya?', text: 'Gaya adalah dorongan atau tarikan. Saat kamu menarik laci atau mendorong pintu, kamu memberi gaya.' },
      { title: 'Akibat gaya', text: 'Gaya bisa membuat benda bergerak, berhenti, berbelok, atau berubah bentuk.' },
      { title: 'Macam-macam gaya', text: 'Gaya otot dari tubuh kita. Gaya magnet menarik benda dari besi. Gaya gravitasi menarik benda jatuh ke bawah.' },
    ],
    example: { title: 'Coba sendiri', text: 'Tekan plastisin dengan jarimu. Bentuknya berubah karena kamu memberi gaya.' },
    remember: 'Gaya = dorongan atau tarikan.',
    questions: [
      { question: 'Mendorong meja adalah contoh…', options: ['Gaya', 'Wujud benda', 'Rantai makanan'], correct: 0, explanation: 'Mendorong adalah gaya.' },
      { question: 'Buah jatuh dari pohon karena gaya…', options: ['Magnet', 'Gravitasi', 'Otot'], correct: 1, explanation: 'Gravitasi menarik benda ke bawah.' },
      { question: 'Meremas plastisin membuat plastisin…', options: ['Membeku', 'Mencair', 'Berubah bentuk'], correct: 2, explanation: 'Gaya bisa mengubah bentuk benda.' },
      { question: 'Magnet dapat menarik…', options: ['Paku besi', 'Kertas', 'Kayu'], correct: 0, explanation: 'Magnet menarik benda dari besi.' },
    ],
  },
  keragaman: {
    id: 'keragaman',
    subject: 'IPS',
    title: 'Keragaman budaya Indonesia',
    lead: 'Berbeda-beda suku dan budaya, tetapi tetap satu.',
    sticker: 'globe',
    tone: 'peach',
    cards: [
      { title: 'Kaya budaya', text: 'Indonesia punya ratusan suku dan bahasa daerah, juga rumah adat, tarian, dan makanan khas.' },
      { title: 'Contohnya', text: 'Tari Saman dari Aceh, Tari Kecak dari Bali, dan Rumah Gadang dari Sumatra Barat.' },
      { title: 'Bhinneka Tunggal Ika', text: 'Artinya berbeda-beda tetapi tetap satu. Kita menghargai logat, kebiasaan, dan agama teman.' },
    ],
    remember: 'Perbedaan membuat kita kaya, bukan terpisah.',
    questions: [
      { question: 'Semboyan "berbeda-beda tetapi tetap satu" adalah…', options: ['Tut Wuri Handayani', 'Bhinneka Tunggal Ika', 'Gotong royong'], correct: 1, explanation: 'Bhinneka Tunggal Ika adalah semboyan bangsa Indonesia.' },
      { question: 'Tari Saman berasal dari…', options: ['Aceh', 'Bali', 'Papua'], correct: 0, explanation: 'Tari Saman berasal dari Aceh.' },
      { question: 'Teman barumu berbicara dengan logat daerah yang berbeda. Sikapmu…', options: ['Menirukan untuk mengejek', 'Menjauhinya', 'Menghargai dan berteman dengannya'], correct: 2, explanation: 'Menghargai perbedaan adalah sikap Bhinneka Tunggal Ika.' },
      { question: 'Rumah Gadang adalah rumah adat dari…', options: ['Jawa Tengah', 'Sumatra Barat', 'Kalimantan Timur'], correct: 1, explanation: 'Rumah Gadang berasal dari Sumatra Barat.' },
    ],
  },

  // ---- Kelas 5 (migration 36). ----
  'jejak-digital': {
    id: 'jejak-digital',
    subject: 'Keamanan digital',
    title: 'Jejak digital dan berbagi foto',
    lead: 'Pikir dulu sebelum mengunggah, karena internet sulit lupa.',
    sticker: 'lock',
    tone: 'sky',
    cards: [
      { title: 'Jejak digital', text: 'Apa yang kamu unggah bisa disimpan atau ditangkap layar orang lain, bahkan setelah kamu hapus.' },
      { title: 'Tiga pertanyaan', text: 'Sebelum mengunggah, tanya: Apakah aman? Apakah baik? Apakah aku rela semua orang melihatnya? Untuk foto orang lain, minta izin dulu.' },
      { title: 'Kalau terjadi padamu', text: 'Jika fotomu disebar dan membuatmu tidak nyaman, itu bukan salahmu. Cerita ke orang dewasa tepercaya, simpan buktinya, lalu laporkan bersama mereka.' },
    ],
    example: { title: 'Contoh fiktif', text: 'Nadia ingin mengunggah foto di depan rumah. Ia melihat nomor rumahnya terlihat, jadi ia memilih foto lain.' },
    remember: 'Data pribadi dan foto orang lain perlu dijaga.',
    questions: [
      { question: 'Foto yang sudah dihapus dari internet…', options: ['Pasti hilang selamanya', 'Mungkin sudah disimpan atau disebar orang lain', 'Tidak pernah bisa dilihat'], correct: 1, explanation: 'Orang lain bisa sudah menyimpan atau menangkap layarnya.' },
      { question: 'Kamu ingin mengunggah foto lucu temanmu. Yang perlu dilakukan dulu adalah…', options: ['Minta izin temanmu', 'Langsung mengunggahnya', 'Menambahkan ejekan'], correct: 0, explanation: 'Foto orang lain hanya diunggah dengan izinnya.' },
      { question: 'Foto mana yang paling aman diunggah?', options: ['Foto di depan rumah dengan nomor rumah terlihat', 'Foto memakai seragam dan nama sekolah', 'Foto gambar karyamu tanpa data pribadi'], correct: 2, explanation: 'Foto tanpa data pribadi tidak membantu orang asing menemukanmu.' },
      { question: 'Seseorang menyebarkan foto yang membuatmu malu. Apa langkahmu?', options: ['Diam karena merasa bersalah', 'Cerita ke orang dewasa tepercaya dan laporkan', 'Membalas dengan menyebarkan fotonya'], correct: 1, explanation: 'Itu bukan salahmu. Minta bantuan orang dewasa tepercaya.' },
    ],
  },
  'berani-bersuara': {
    id: 'berani-bersuara',
    subject: 'Pertemanan',
    title: 'Jadi teman yang berani bersuara',
    lead: 'Saat melihat perundungan, kamu bisa membantu dengan cara yang aman.',
    sticker: 'medal',
    tone: 'rose',
    cards: [
      { title: 'Penonton punya kekuatan', text: 'Perundungan sering berhenti kalau tidak ada yang ikut tertawa atau menonton.' },
      { title: 'Cara aman membantu', text: 'Temani temanmu, ajak ia pergi, atau bilang "Berhenti, itu tidak lucu" jika aman. Lalu beri tahu orang dewasa.' },
      { title: 'Melapor bukan mengadu', text: 'Mengadu bertujuan membuat orang kena masalah. Melapor bertujuan membuat orang aman. Di internet juga: jangan ikut menyukai atau menyebarkan.' },
    ],
    example: { title: 'Cerita fiktif', text: 'Di grup kelas ada stiker yang mengejek Dimas. Ayu tidak ikut menyebarkan. Ia menyimpan tangkapan layar dan menunjukkannya ke wali kelas.' },
    remember: 'Satu suara baik bisa mengubah suasana.',
    questions: [
      { question: 'Teman-teman menertawakan Sari yang diejek. Apa yang bisa kamu lakukan?', options: ['Ikut tertawa', 'Tidak ikut tertawa dan ajak Sari pergi', 'Merekam lalu menyebarkan'], correct: 1, explanation: 'Tidak ikut tertawa dan menemani Sari adalah cara aman membantu.' },
      { question: 'Apa beda melapor dan mengadu?', options: ['Melapor bertujuan membuat orang aman', 'Keduanya sama saja', 'Melapor bertujuan membuat orang kena masalah'], correct: 0, explanation: 'Melapor dilakukan supaya semua orang aman.' },
      { question: 'Di grup kelas ada pesan yang mengejek seorang teman. Sikap yang tepat…', options: ['Memberi tanda suka', 'Meneruskan ke grup lain', 'Tidak ikut menyebarkan dan memberi tahu orang dewasa'], correct: 2, explanation: 'Jangan ikut menyebarkan. Beri tahu orang dewasa tepercaya.' },
    ],
  },

  // ---- Kelas 6 (migration 36). ----
  'bangun-ruang': {
    id: 'bangun-ruang',
    subject: 'Matematika',
    title: 'Volume kubus dan balok',
    lead: 'Menghitung berapa banyak ruang yang bisa diisi sebuah bangun.',
    sticker: 'calc',
    tone: 'sun',
    cards: [
      { title: 'Apa itu volume?', text: 'Volume adalah banyak ruang di dalam bangun. Satuannya kubik, misalnya cm³.' },
      { title: 'Kubus', text: 'Semua rusuknya sama panjang. Volume = sisi × sisi × sisi.' },
      { title: 'Balok', text: 'Volume = panjang × lebar × tinggi.' },
    ],
    example: { title: 'Contoh fiktif', text: 'Kotak pensil berukuran 10 cm × 4 cm × 3 cm. Volumenya 10 × 4 × 3 = 120 cm³.' },
    remember: 'Kubus s × s × s, balok p × l × t.',
    questions: [
      { question: 'Volume kubus dengan rusuk 3 cm adalah…', options: ['9 cm³', '27 cm³', '12 cm³'], correct: 1, explanation: '3 × 3 × 3 = 27 cm³.' },
      { question: 'Balok panjang 5 cm, lebar 2 cm, tinggi 4 cm. Volumenya…', options: ['40 cm³', '11 cm³', '20 cm³'], correct: 0, explanation: '5 × 2 × 4 = 40 cm³.' },
      { question: 'Rumus volume balok adalah…', options: ['s × s', 'p + l + t', 'p × l × t'], correct: 2, explanation: 'Volume balok = panjang × lebar × tinggi.' },
      { question: 'Berapa kubus kecil (rusuk 1 cm) yang memenuhi kubus berusuk 2 cm?', options: ['4', '8', '6'], correct: 1, explanation: '2 × 2 × 2 = 8 kubus kecil.' },
    ],
  },
  'fakta-opini': {
    id: 'fakta-opini',
    subject: 'Bahasa Indonesia',
    title: 'Fakta, opini, dan hoaks',
    lead: 'Bedakan kenyataan, pendapat, dan berita bohong.',
    sticker: 'alert',
    tone: 'lilac',
    cards: [
      { title: 'Fakta dan opini', text: 'Fakta bisa dibuktikan kebenarannya. Opini adalah pendapat, sering memakai kata "menurutku", "paling", atau "sebaiknya".' },
      { title: 'Ciri hoaks', text: 'Judulnya heboh, menyuruh "Sebarkan sekarang!", dan sumbernya tidak jelas.' },
      { title: 'Cek dulu', text: 'Cari sumber resmi atau tanya guru dan orang tua. Kalau ragu, jangan disebarkan.' },
    ],
    remember: 'Saring dulu, baru sebarkan.',
    questions: [
      { question: 'Mana yang termasuk fakta?', options: ['Monas berada di Jakarta', 'Monas tempat paling seru', 'Menurutku Monas indah'], correct: 0, explanation: 'Letak Monas bisa dibuktikan, jadi itu fakta.' },
      { question: 'Kalimat "Bakso adalah makanan paling enak" adalah…', options: ['Fakta', 'Opini', 'Berita resmi'], correct: 1, explanation: 'Rasa enak adalah pendapat, jadi opini.' },
      { question: 'Ada pesan berantai: "Sekolah libur sebulan! Sebarkan sekarang!" tanpa sumber. Sebaiknya…', options: ['Langsung menyebarkannya', 'Percaya saja', 'Cek ke guru atau sumber resmi dulu'], correct: 2, explanation: 'Pesan heboh tanpa sumber perlu dicek sebelum dipercaya.' },
    ],
  },
  'tata-surya': {
    id: 'tata-surya',
    subject: 'IPA',
    title: 'Mengenal tata surya',
    lead: 'Matahari, planet, dan gerak Bumi.',
    sticker: 'star',
    tone: 'mint',
    cards: [
      { title: 'Matahari pusatnya', text: 'Matahari adalah bintang. Delapan planet mengelilinginya: Merkurius, Venus, Bumi, Mars, Jupiter, Saturnus, Uranus, dan Neptunus.' },
      { title: 'Paling dekat dan paling besar', text: 'Merkurius paling dekat dengan Matahari. Jupiter adalah planet terbesar.' },
      { title: 'Gerak Bumi', text: 'Rotasi: Bumi berputar pada porosnya, sekitar 24 jam, sehingga ada siang dan malam. Revolusi: Bumi mengelilingi Matahari, sekitar 365 hari.' },
    ],
    remember: 'Rotasi membuat siang dan malam. Revolusi membuat satu tahun.',
    questions: [
      { question: 'Pusat tata surya kita adalah…', options: ['Bumi', 'Matahari', 'Bulan'], correct: 1, explanation: 'Semua planet mengelilingi Matahari.' },
      { question: 'Pergantian siang dan malam terjadi karena…', options: ['Rotasi Bumi', 'Revolusi Bumi', 'Bulan bersinar'], correct: 0, explanation: 'Bumi berputar pada porosnya, sehingga ada siang dan malam.' },
      { question: 'Planet terbesar di tata surya adalah…', options: ['Mars', 'Merkurius', 'Jupiter'], correct: 2, explanation: 'Jupiter adalah planet terbesar.' },
      { question: 'Planet yang paling dekat dengan Matahari adalah…', options: ['Venus', 'Merkurius', 'Neptunus'], correct: 1, explanation: 'Merkurius berada paling dekat dengan Matahari.' },
    ],
  },
  'kenalan-online': {
    id: 'kenalan-online',
    subject: 'Keamanan digital',
    title: 'Hati-hati kenalan di internet',
    lead: 'Kenali tanda bahaya dan ingat: kamu selalu boleh berhenti.',
    sticker: 'shield',
    tone: 'sky',
    cards: [
      { title: 'Orang bisa berpura-pura', text: 'Di internet, siapa pun bisa memakai nama, umur, dan foto palsu.' },
      { title: 'Tanda bahaya', text: 'Terlalu sering memuji atau memberi hadiah, meminta foto, meminta "rahasia berdua", atau mengajak bertemu diam-diam.' },
      { title: 'Kalau sudah terlanjur', text: 'Itu bukan salahmu dan kamu tidak akan dihukum karena bercerita. Simpan bukti, cerita ke orang dewasa tepercaya, lalu blokir dan laporkan bersama mereka.' },
    ],
    example: { title: 'Contoh fiktif', text: 'Kenalan di aplikasi mengaku seumuran dengan Fira dan memintanya merahasiakan obrolan mereka. Fira merasa aneh, berhenti membalas, dan cerita ke ibunya.' },
    remember: 'Tidak kirim foto pribadi, tidak bertemu tanpa orang tua atau wali.',
    questions: [
      { question: 'Kenalan online bilang ia seumuran denganmu dan ingin "rahasia berdua". Ini…', options: ['Tanda persahabatan sejati', 'Tanda bahaya, cerita ke orang dewasa tepercaya', 'Hal biasa yang tidak perlu diceritakan'], correct: 1, explanation: 'Meminta rahasia berdua adalah tanda bahaya.' },
      { question: 'Ia meminta fotomu dan berjanji memberi pulsa. Kamu…', options: ['Menolak, menyimpan bukti, dan memberi tahu orang dewasa', 'Mengirim foto agar dapat pulsa', 'Mengirim foto teman saja'], correct: 0, explanation: 'Jangan kirim foto. Simpan buktinya dan minta bantuan.' },
      { question: 'Ia mengajak bertemu di taman tanpa memberi tahu orang tua. Kamu…', options: ['Datang sendirian', 'Datang bersama teman sebaya saja', 'Menolak dan cerita ke orang tua atau wali'], correct: 2, explanation: 'Ajakan bertemu diam-diam tidak aman.' },
      { question: 'Kamu terlanjur mengirim sesuatu dan sekarang takut. Yang benar…', options: ['Kamu pantas dihukum', 'Itu bukan salahmu, cerita ke orang dewasa tepercaya', 'Simpan sendiri saja'], correct: 1, explanation: 'Orang yang memintanya yang salah. Kamu berhak dibantu.' },
    ],
  },
};

// Display order inside each grade. The database decides which grade sees which lesson.
export const subjectOrder: QuizId[] = [
  'berhitung', 'membaca', 'panca-indra', // kelas 1
  'nilai-tempat', 'kalimat', 'aturan', // kelas 2
  'perkalian', 'cerita', 'wujud-benda', // kelas 3
  'pembagian', 'sinonim', 'gaya', 'keragaman', // kelas 4
  'matematika', 'bahasa-indonesia', 'ipa', // kelas 5
  'bangun-ruang', 'fakta-opini', 'tata-surya', 'ips', 'ppkn', // kelas 6
];
export const specialOrder: QuizId[] = [
  'tubuhku', 'perasaanku', // kelas 1
  'rahasia', 'berbagi', // kelas 2
  'minta-tolong', 'aman-online', // kelas 3
  'keamanan-digital', 'pertemanan', // kelas 4
  'jejak-digital', 'berani-bersuara', // kelas 5
  'kenalan-online', // kelas 6
];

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
  { text: 'Kenalan online memintamu mengirim foto dan merahasiakannya dari orang tua.', safe: false, why: 'Meminta foto dan rahasia berdua adalah tanda bahaya. Berhenti membalas dan cerita ke orang dewasa tepercaya.' },
  { text: 'Kamu minta izin dulu sebelum mengunggah foto temanmu.', safe: true, why: 'Foto orang lain hanya diunggah kalau orangnya setuju.' },
  { text: 'Pesan berantai: “Sebarkan sekarang atau sial seminggu!”', safe: false, why: 'Pesan yang menakut-nakuti dan menyuruh menyebarkan biasanya hoaks. Tidak perlu diteruskan.' },
  { text: 'Kamu bilang ke Ibu, “Aku sedang sedih,” saat ada yang mengganggumu.', safe: true, why: 'Menceritakan perasaanmu membantu orang dewasa menjagamu.' },
];
