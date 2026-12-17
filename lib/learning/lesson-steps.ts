import type { LessonId } from '@/components/student-app/lesson-meta';

// How a lesson's material is presented: numbered steps, each with text (may use **bold**) and visual
// blocks such as a formula, a worked example, a diagram, a comparison or a short checklist.
export type SolveStep = { title: string; formula: string };
export type StepBlock =
  | { kind: 'formula'; label: string; formula: string }
  | { kind: 'balance' }
  | { kind: 'solve'; label?: string; steps: SolveStep[]; check: string }
  | { kind: 'examples'; label: string; items: { tag: string; text: string; note?: string }[] }
  | { kind: 'compare'; bad: { title: string; items: string[] }; good: { title: string; items: string[] } }
  | { kind: 'flow'; label: string; rows: { name: string; chain: string[] }[] }
  | { kind: 'energy' }
  | { kind: 'ph'; markers: { label: string; value: number }[] }
  | { kind: 'graph'; lines: { m: number; c: number; label: string }[]; caption: string }
  | { kind: 'motion' }
  | { kind: 'table'; label: string; head: string[]; rows: string[][] }
  | { kind: 'checklist'; label: string; items: { title: string; text?: string }[] }
  | { kind: 'meter'; label: string; items: { word: string; value: number; meaning: string }[] }
  | { kind: 'chat'; label: string; messages: { from: 'them' | 'me'; text: string; flag?: string }[] }
  | { kind: 'tip'; text: string };
export type LessonStep = { title: string; text: string; blocks?: StepBlock[] };
// How a practice question is shown: a short instruction plus a formula box or an example box.
export type QuizDisplay = { prompt: string; formula?: string; example?: { label: string; text: string } };
export type LessonView = { summary?: string; short?: string; steps: LessonStep[]; quiz: QuizDisplay[] };

export const lessonViews: Record<LessonId, LessonView> = {
  'smp-matematika': {
    summary: 'Mencari nilai **x** dengan menjaga kedua ruas tetap seimbang.',
    short: 'PLSV',
    quiz: [
      { prompt: 'Tentukan nilai x yang memenuhi persamaan berikut:', formula: 'x + 7 = 15' },
      { prompt: 'Berapakah nilai x dari persamaan di bawah ini?', formula: '3x = 18' },
      { prompt: 'Selesaikan persamaan berikut untuk mencari nilai x:', formula: '2x − 5 = 9' },
      { prompt: 'Perhatikan langkah ini. Mengapa kedua ruas sama-sama dikurangi 3?', formula: '2x + 3 − 3 = 11 − 3' },
    ],
    steps: [
      {
        title: 'Apa itu PLSV?',
        text: 'Persamaan linear satu variabel adalah kalimat matematika dengan tanda sama dengan (=) yang memuat **satu variabel berpangkat satu**.',
        blocks: [{ kind: 'formula', label: 'Contoh rumus', formula: '2x + 3 = 11' }],
      },
      {
        title: 'Konsep keseimbangan',
        text: 'Bayangkan persamaan seperti **timbangan yang seimbang**. Apa pun operasi yang kamu lakukan di ruas kiri, lakukan juga hal yang sama di ruas kanan.',
        blocks: [{ kind: 'balance' }],
      },
      {
        title: 'Contoh langkah demi langkah',
        text: 'Ikuti alur di bawah untuk menemukan nilai **x** dari soal awal.',
        blocks: [{
          kind: 'solve',
          steps: [
            { title: 'Soal awal', formula: '2x + 3 = 11' },
            { title: 'Kurangi 3 di kedua ruas', formula: '2x = 8' },
            { title: 'Bagi kedua ruas dengan 2', formula: 'x = 4' },
          ],
          check: 'Cek: 2(4) + 3 = 11. Benar, jadi x = 4.',
        }],
      },
      {
        title: 'Hindari kesalahan umum',
        text: 'Kesalahan paling sering adalah mengubah **satu ruas saja**. Bandingkan dua cara di bawah ini.',
        blocks: [
          {
            kind: 'compare',
            bad: { title: 'Kurang tepat', items: ['Kurangi 3 di kiri saja: 2x = 11', 'Bagi 2 di kiri saja: x = 11'] },
            good: { title: 'Tepat', items: ['Kurangi 3 di kedua ruas: 2x = 8', 'Bagi 2 di kedua ruas: x = 4'] },
          },
          { kind: 'tip', text: 'Selalu **cek jawabanmu**: ganti x dengan hasilmu di persamaan awal. Kalau kedua ruas sama, jawabanmu benar.' },
        ],
      },
    ],
  },
  'smp-bahasa-indonesia': {
    summary: 'Menyusun **pendapat** dengan **fakta dan alasan** yang runtut.',
    short: 'Teks eksposisi',
    quiz: [
      { prompt: 'Kalimat di bawah ini adalah pembuka sebuah teks eksposisi. Bagian ini disebut ...', example: { label: 'Kalimat pembuka', text: 'Sekolah sebaiknya menyediakan pojok baca di setiap kelas.' } },
      { prompt: 'Kalimat berikut berisi ...', example: { label: 'Kalimat dari teks', text: 'Membaca setiap hari melatih konsentrasi karena otak terbiasa fokus.' } },
      { prompt: 'Kata hubung yang tepat untuk mengisi bagian kosong adalah ...', example: { label: 'Lengkapi kalimat', text: 'Hujan turun deras sejak pagi. ___ upacara dipindahkan ke aula.' } },
      { prompt: 'Apa tujuan utama teks eksposisi?' },
    ],
    steps: [
      {
        title: 'Apa itu teks eksposisi?',
        text: 'Teks eksposisi menjelaskan suatu gagasan dengan **fakta dan alasan** supaya pembaca paham atau yakin. Strukturnya ada tiga bagian.',
        blocks: [{
          kind: 'examples', label: 'Struktur dan contohnya',
          items: [
            { tag: 'Tesis', text: 'Membaca setiap hari sangat baik untuk pelajar.', note: 'Pendapat penulis' },
            { tag: 'Argumentasi', text: 'Membaca melatih konsentrasi. Selain itu, membaca menambah kosakata sehingga kita lebih mudah menulis.', note: 'Alasan dan bukti' },
            { tag: 'Penegasan ulang', text: 'Oleh sebab itu, mari luangkan 15 menit setiap hari untuk membaca.', note: 'Kesimpulan' },
          ],
        }],
      },
      {
        title: 'Kalimat utama dan penjelas',
        text: '**Kalimat utama** memuat gagasan pokok paragraf. **Kalimat penjelas** memberi rincian, contoh, atau alasan.',
        blocks: [{
          kind: 'examples', label: 'Contoh paragraf',
          items: [
            { tag: 'Utama', text: 'Olahraga pagi membuat tubuh lebih bugar.' },
            { tag: 'Penjelas', text: 'Peredaran darah menjadi lancar dan otot lebih kuat.' },
            { tag: 'Penjelas', text: 'Misalnya, jalan cepat 20 menit sudah membuat badan terasa segar.' },
          ],
        }],
      },
      {
        title: 'Kata penghubung',
        text: 'Kata penghubung membuat alasan dan kesimpulan **runtut**. Pilih sesuai hubungan antarkalimat.',
        blocks: [{
          kind: 'table', label: 'Kata penghubung yang sering dipakai',
          head: ['Kata', 'Fungsi', 'Contoh'],
          rows: [
            ['karena', 'Sebab', 'Aku berangkat pagi karena takut terlambat.'],
            ['oleh sebab itu', 'Akibat', 'Jalan licin. Oleh sebab itu, kami berjalan pelan.'],
            ['misalnya', 'Contoh', 'Buah kaya vitamin, misalnya jeruk.'],
            ['selain itu', 'Tambahan', 'Selain itu, membaca menambah kosakata.'],
          ],
        }],
      },
    ],
  },
  'smp-ipa': {
    summary: 'Energi **berubah bentuk**, tetapi **jumlahnya tetap**.',
    short: 'Energi',
    quiz: [
      { prompt: 'Perubahan energi yang terjadi adalah ...', example: { label: 'Perhatikan', text: 'Kipas angin menyala setelah steker dicolokkan.' } },
      { prompt: 'Energi yang dimiliki buku itu adalah energi ...', example: { label: 'Perhatikan', text: 'Buku diam di atas rak setinggi 2 meter.' } },
      { prompt: 'Pernyataan yang benar tentang hukum kekekalan energi adalah ...' },
      { prompt: 'Selain cahaya, lampu pijar juga menghasilkan ...', formula: 'Listrik → Cahaya + ?' },
    ],
    steps: [
      {
        title: 'Hukum kekekalan energi',
        text: 'Energi **tidak dapat diciptakan atau dimusnahkan**, hanya berubah bentuk. Perhatikan perubahan energi pada alat di sekitarmu.',
        blocks: [{
          kind: 'flow', label: 'Contoh perubahan energi',
          rows: [
            { name: 'Kipas angin', chain: ['Listrik', 'Gerak'] },
            { name: 'Setrika', chain: ['Listrik', 'Panas'] },
            { name: 'Senter', chain: ['Kimia (baterai)', 'Listrik', 'Cahaya'] },
            { name: 'Tumbuhan', chain: ['Cahaya', 'Kimia (makanan)'] },
          ],
        }],
      },
      {
        title: 'Energi potensial dan kinetik',
        text: '**Energi potensial** dimiliki benda karena kedudukannya, misalnya bola di tempat tinggi. **Energi kinetik** dimiliki benda yang bergerak. Saat bola jatuh, energi potensial berubah menjadi kinetik.',
        blocks: [{ kind: 'energy' }],
      },
      {
        title: 'Cara menentukan perubahan energi',
        text: 'Tanyakan dua hal: **energi apa yang masuk** dan **energi apa yang keluar**. Contohnya lampu pijar.',
        blocks: [
          {
            kind: 'solve', label: 'Contoh: lampu pijar',
            steps: [
              { title: 'Energi yang masuk', formula: 'Listrik' },
              { title: 'Energi utama yang keluar', formula: 'Cahaya' },
              { title: 'Energi yang ikut keluar', formula: 'Panas' },
            ],
            check: 'Jadi, lampu pijar: listrik → cahaya + panas.',
          },
          { kind: 'tip', text: 'Jumlah energi cahaya dan panas **sama dengan** energi listrik yang masuk. Tidak ada yang hilang.' },
        ],
      },
    ],
  },
  'smp-bahasa-inggris': {
    summary: 'Membicarakan **kebiasaan** dan **fakta** dalam bahasa Inggris.',
    short: 'Simple present',
    quiz: [
      { prompt: 'Choose the correct sentence.' },
      { prompt: 'Complete the sentence:', example: { label: 'Sentence', text: 'He ___ not like spicy food.' } },
      { prompt: 'The word "always" in the sentence below means ...', example: { label: 'Sentence', text: 'I always brush my teeth before bed.' } },
      { prompt: 'Which question is correct?' },
    ],
    steps: [
      {
        title: 'Kapan dipakai?',
        text: 'Simple present tense dipakai untuk **kebiasaan**, **fakta**, dan **jadwal tetap**.',
        blocks: [{
          kind: 'examples', label: 'Contoh kalimat',
          items: [
            { tag: 'Kebiasaan', text: 'I wake up at 5 a.m. every day.', note: 'Aku bangun jam 5 pagi setiap hari.' },
            { tag: 'Fakta', text: 'The sun rises in the east.', note: 'Matahari terbit di timur.' },
            { tag: 'Jadwal', text: 'The school bus leaves at 6.30.', note: 'Bus sekolah berangkat pukul 6.30.' },
          ],
        }],
      },
      {
        title: 'Rumus kalimat positif',
        text: 'Untuk subjek **he, she, it**, tambahkan **-s** atau **-es** pada kata kerja. Subjek lain memakai kata kerja bentuk dasar.',
        blocks: [
          { kind: 'formula', label: 'Rumus', formula: 'S + V1 (s/es) + O' },
          {
            kind: 'table', label: 'Bentuk kata kerja',
            head: ['Subjek', 'Kata kerja', 'Contoh'],
            rows: [
              ['I, you, we, they', 'play, watch', 'They play football.'],
              ['he, she, it', 'plays, watches', 'She watches TV.'],
              ['he, she, it (akhiran o)', 'goes, does', 'He goes to school.'],
            ],
          },
        ],
      },
      {
        title: 'Kalimat negatif dan tanya',
        text: 'Pakai **do** atau **does**. Setelah does, kata kerja **kembali ke bentuk dasar**.',
        blocks: [{
          kind: 'compare',
          bad: { title: 'Kurang tepat', items: ['He does not likes noodles.', 'Does she plays the piano?'] },
          good: { title: 'Tepat', items: ['He does not like noodles.', 'Does she play the piano?'] },
        }],
      },
      {
        title: 'Kata keterangan frekuensi',
        text: 'Kata ini menunjukkan **seberapa sering** sesuatu dilakukan. Letakkan sebelum kata kerja: "I **usually** walk to school."',
        blocks: [{
          kind: 'meter', label: 'Seberapa sering?',
          items: [
            { word: 'always', value: 100, meaning: 'selalu' },
            { word: 'usually', value: 80, meaning: 'biasanya' },
            { word: 'often', value: 60, meaning: 'sering' },
            { word: 'sometimes', value: 35, meaning: 'kadang-kadang' },
            { word: 'never', value: 0, meaning: 'tidak pernah' },
          ],
        }],
      },
    ],
  },
  'smp-keamanan-digital': {
    summary: '**Berpikir dulu** sebelum mengunggah dan membagikan.',
    short: 'Jejak digital',
    quiz: [
      { prompt: 'Yang termasuk jejak digital adalah ...' },
      { prompt: 'Kamu menerima pesan berantai ini. Langkah terbaik sebelum membagikannya adalah ...', example: { label: 'Pesan berantai (contoh fiktif)', text: 'PENTING!!! Sebarkan ke semua grup sekarang juga sebelum dihapus!' } },
      { prompt: 'Informasi yang sebaiknya tidak dibagikan secara publik adalah ...' },
      { prompt: 'Apa yang sebaiknya kamu lakukan?', example: { label: 'Situasi', text: 'Akun asing yang tidak kamu kenal tiba-tiba meminta foto pribadimu.' } },
    ],
    steps: [
      {
        title: 'Apa itu jejak digital?',
        text: 'Jejak digital adalah semua data yang kamu tinggalkan saat memakai internet. Jejak ini **bisa bertahan lama** dan dilihat orang lain.',
        blocks: [{
          kind: 'examples', label: 'Contoh jejak digital',
          items: [
            { tag: 'Unggahan', text: 'Foto, video, dan status yang kamu bagikan.' },
            { tag: 'Interaksi', text: 'Komentar, tanda suka, dan pesan di grup.' },
            { tag: 'Lokasi', text: 'Tempat yang kamu tandai atau terlihat di foto.' },
          ],
        }],
      },
      {
        title: 'Menilai sebuah kabar',
        text: 'Kabar yang membuatmu **langsung marah atau takut** perlu diperiksa dulu sebelum dibagikan.',
        blocks: [
          {
            kind: 'examples', label: 'Contoh pesan berantai (fiktif)',
            items: [{ tag: 'Waspada', text: 'PENTING!!! Besok semua sekolah libur. Sebarkan ke 10 grup sekarang!', note: 'Tanda hoaks: huruf kapital, desakan menyebar, tanpa sumber dan tanggal.' }],
          },
          {
            kind: 'checklist', label: 'Cek dulu sebelum membagikan',
            items: [
              { title: 'Siapa sumbernya?', text: 'Apakah dari akun resmi sekolah atau media tepercaya?' },
              { title: 'Kapan terjadinya?', text: 'Kabar lama sering disebar ulang seolah baru.' },
              { title: 'Ada yang memberitakan sama?', text: 'Bandingkan dengan beberapa sumber tepercaya.' },
              { title: 'Tahan dulu', text: 'Kalau ragu, jangan dibagikan.' },
            ],
          },
        ],
      },
      {
        title: 'Jaga privasimu',
        text: 'Beberapa informasi aman dibagikan, tetapi ada yang **sebaiknya disimpan sendiri**.',
        blocks: [{
          kind: 'compare',
          bad: { title: 'Jangan dibagikan', items: ['Alamat rumah', 'Nomor telepon', 'Lokasi saat ini', 'Kata sandi'] },
          good: { title: 'Lebih aman', items: ['Hobi umum', 'Warna favorit', 'Buku kesukaan', 'Karya yang tidak menunjukkan lokasi'] },
        }],
      },
      {
        title: 'Jika ada yang meminta foto pribadi',
        text: 'Permintaan foto pribadi dari siapa pun adalah **tanda bahaya**. Kamu tidak salah dan berhak meminta bantuan.',
        blocks: [{
          kind: 'checklist', label: 'Langkah aman',
          items: [
            { title: 'Jangan kirim apa pun' },
            { title: 'Simpan bukti', text: 'Tangkapan layar percakapan dan nama akunnya.' },
            { title: 'Blokir dan laporkan akunnya', text: 'Lewat fitur lapor di aplikasi.' },
            { title: 'Ceritakan ke orang dewasa tepercaya', text: 'Orang tua, wali, atau guru BK.' },
          ],
        }],
      },
    ],
  },
  'smp-empati': {
    summary: '**Tidak ikut menyakiti**, menemani, dan **mencari bantuan**.',
    short: 'Empati',
    quiz: [
      { prompt: 'Perilaku yang termasuk perundungan adalah ...' },
      { prompt: 'Langkah yang baik adalah ...', example: { label: 'Situasi', text: 'Di grup kelas, beberapa anak terus mengirim stiker ejekan untuk foto temanmu.' } },
      { prompt: 'Empati artinya ...' },
      { prompt: 'Jika menolong langsung terasa berbahaya, kamu sebaiknya ...' },
    ],
    steps: [
      {
        title: 'Bercanda atau perundungan?',
        text: 'Perundungan adalah perilaku menyakiti yang **dilakukan berulang** kepada orang yang **sulit membela diri**, termasuk lewat dunia maya.',
        blocks: [{
          kind: 'compare',
          bad: { title: 'Perundungan', items: ['Ada yang tersakiti', 'Terjadi berulang', 'Tetap dilakukan walau diminta berhenti', 'Korban sulit membela diri'] },
          good: { title: 'Bercanda sehat', items: ['Semua ikut tertawa', 'Tidak ada yang direndahkan', 'Langsung berhenti saat diminta', 'Posisi semua setara'] },
        }],
      },
      {
        title: 'Apa itu empati?',
        text: 'Empati berarti **berusaha memahami perasaan orang lain**. Kalimat sederhana bisa membuat temanmu merasa tidak sendirian.',
        blocks: [{
          kind: 'examples', label: 'Contoh kalimat empati',
          items: [
            { tag: 'Peduli', text: '"Aku lihat kamu sedih. Mau cerita?"' },
            { tag: 'Menguatkan', text: '"Itu bukan salahmu."' },
            { tag: 'Menemani', text: '"Aku temani ke guru BK, ya?"' },
          ],
        }],
      },
      {
        title: 'Peran saksi',
        text: 'Saksi punya peran penting. Kamu **tidak harus melawan pelaku sendirian**; keselamatanmu juga penting.',
        blocks: [
          {
            kind: 'checklist', label: 'Yang bisa dilakukan saksi',
            items: [
              { title: 'Tidak ikut menertawakan atau menyebarkan' },
              { title: 'Temani temanmu', text: 'Ajak menjauh dari situasi itu bila aman.' },
              { title: 'Simpan bukti bila terjadi di dunia maya' },
              { title: 'Lapor ke orang dewasa tepercaya', text: 'Guru, guru BK, atau orang tua.' },
            ],
          },
          { kind: 'tip', text: 'Kalau menolong langsung terasa berbahaya, **cari bantuan orang dewasa** lebih dulu.' },
        ],
      },
    ],
  },
  'sma-matematika': {
    summary: 'Membaca **kemiringan garis** dan **titik potongnya**.',
    short: 'Fungsi linear',
    quiz: [
      { prompt: 'Diketahui fungsi berikut. Berapa nilai f(4)?', formula: 'f(x) = 2x + 3' },
      { prompt: 'Gradien garis berikut adalah ...', formula: 'y = −3x + 5' },
      { prompt: 'Gradien garis yang melalui kedua titik ini adalah ...', formula: 'A(1, 2) dan B(3, 8)' },
      { prompt: 'Garis berikut memotong sumbu x di ...', formula: 'y = 4x − 8' },
    ],
    steps: [
      {
        title: 'Bentuk fungsi linear',
        text: 'Fungsi linear berbentuk **f(x) = mx + c**. Angka **m** adalah gradien (kemiringan) dan **c** adalah titik potong dengan sumbu y.',
        blocks: [
          { kind: 'formula', label: 'Bentuk umum', formula: 'f(x) = mx + c' },
          { kind: 'graph', lines: [{ m: 2, c: 1, label: 'y = 2x + 1' }], caption: 'Garis y = 2x + 1 memotong sumbu y di (0, 1). Setiap x naik 1, y naik 2.' },
        ],
      },
      {
        title: 'Menghitung gradien',
        text: 'Gradien dari dua titik dihitung dengan **selisih y dibagi selisih x**.',
        blocks: [
          { kind: 'formula', label: 'Rumus gradien', formula: 'm = (y₂ − y₁) ÷ (x₂ − x₁)' },
          {
            kind: 'solve', label: 'Contoh: titik (2, 1) dan (4, 7)',
            steps: [
              { title: 'Masukkan ke rumus', formula: 'm = (7 − 1) ÷ (4 − 2)' },
              { title: 'Hitung selisihnya', formula: 'm = 6 ÷ 2' },
              { title: 'Hasil', formula: 'm = 3' },
            ],
            check: 'Gradien 3 bernilai positif, jadi garisnya naik.',
          },
        ],
      },
      {
        title: 'Naik atau turun?',
        text: 'Gradien **positif** membuat garis **naik** dari kiri ke kanan. Gradien **negatif** membuat garis **turun**.',
        blocks: [{ kind: 'graph', lines: [{ m: 1, c: 1, label: 'y = x + 1 (naik)' }, { m: -1, c: 6, label: 'y = −x + 6 (turun)' }], caption: 'Dua garis dengan gradien 1 dan −1.' }],
      },
      {
        title: 'Titik potong sumbu x',
        text: 'Titik potong dengan sumbu x didapat saat **f(x) = 0**.',
        blocks: [{
          kind: 'solve', label: 'Contoh: f(x) = 2x − 6',
          steps: [
            { title: 'Buat f(x) = 0', formula: '2x − 6 = 0' },
            { title: 'Tambah 6 di kedua ruas', formula: '2x = 6' },
            { title: 'Bagi kedua ruas dengan 2', formula: 'x = 3' },
          ],
          check: 'Titik potongnya (3, 0). Cek: 2(3) − 6 = 0.',
        }],
      },
    ],
  },
  'sma-fisika': {
    summary: 'Membedakan **kecepatan tetap** dan **percepatan tetap**.',
    short: 'Gerak lurus',
    quiz: [
      { prompt: 'Sepeda bergerak dengan kecepatan tetap. Berapa kecepatannya?', formula: 's = 100 m, t = 20 s' },
      { prompt: 'Ciri gerak lurus beraturan (GLB) adalah ...' },
      { prompt: 'Mobil mulai dari diam. Berapa kecepatan akhirnya?', formula: 'v₀ = 0, a = 2 m/s², t = 5 s' },
      { prompt: 'Satuan percepatan dalam SI adalah ...' },
    ],
    steps: [
      {
        title: 'Gerak lurus beraturan (GLB)',
        text: 'Pada GLB, **kecepatannya tetap**. Jarak yang ditempuh setiap detik selalu sama.',
        blocks: [{ kind: 'formula', label: 'Rumus GLB', formula: 'v = s ÷ t' }],
      },
      {
        title: 'Gerak lurus berubah beraturan (GLBB)',
        text: 'Pada GLBB, **percepatannya tetap**, sehingga kecepatan bertambah (atau berkurang) secara teratur. Lihat perbedaannya pada diagram.',
        blocks: [
          { kind: 'formula', label: 'Rumus GLBB', formula: 'v = v₀ + a × t' },
          { kind: 'motion' },
        ],
      },
      {
        title: 'Contoh soal GLBB',
        text: 'Sebuah motor bergerak **4 m/s**, lalu dipercepat **3 m/s²** selama **4 s**. Berapa kecepatan akhirnya?',
        blocks: [{
          kind: 'solve',
          steps: [
            { title: 'Tulis yang diketahui', formula: 'v₀ = 4, a = 3, t = 4' },
            { title: 'Masukkan ke rumus', formula: 'v = 4 + 3 × 4' },
            { title: 'Hitung', formula: 'v = 16 m/s' },
          ],
          check: 'Kecepatan akhir motor 16 m/s.',
        }],
      },
      {
        title: 'Satuan SI',
        text: 'Gunakan satuan SI supaya hitunganmu konsisten.',
        blocks: [
          {
            kind: 'table', label: 'Besaran gerak',
            head: ['Besaran', 'Simbol', 'Satuan'],
            rows: [['Jarak', 's', 'meter (m)'], ['Waktu', 't', 'sekon (s)'], ['Kecepatan', 'v', 'm/s'], ['Percepatan', 'a', 'm/s²']],
          },
          { kind: 'tip', text: 'Mengubah km/jam ke m/s: **bagi dengan 3,6**. Contoh: 36 km/jam = 10 m/s.' },
        ],
      },
    ],
  },
  'sma-kimia': {
    summary: 'Mengenali sifat larutan dari **pH** dan **kertas lakmus**.',
    short: 'Asam dan basa',
    quiz: [
      { prompt: 'Larutan dengan pH berikut bersifat ...', formula: 'pH = 3' },
      { prompt: 'Larutan itu bersifat ...', example: { label: 'Hasil uji', text: 'Kertas lakmus merah dicelupkan ke larutan dan berubah menjadi biru.' } },
      { prompt: 'Bahan di rumah yang bersifat basa adalah ...' },
      { prompt: 'Air murni pada suhu ruang memiliki pH sekitar ...' },
    ],
    steps: [
      {
        title: 'Skala pH',
        text: 'Skala pH berkisar **0 sampai 14**. pH **kurang dari 7 asam**, pH **7 netral**, dan pH **lebih dari 7 basa**.',
        blocks: [{ kind: 'ph', markers: [{ label: 'Air jeruk', value: 2 }, { label: 'Kopi', value: 5 }, { label: 'Air murni', value: 7 }, { label: 'Air sabun', value: 10 }] }],
      },
      {
        title: 'Kertas lakmus',
        text: 'Kertas lakmus berubah warna sesuai sifat larutan. Ingat: **asam memerahkan**, **basa membirukan**.',
        blocks: [{
          kind: 'table', label: 'Perubahan warna lakmus',
          head: ['Larutan', 'Lakmus merah', 'Lakmus biru'],
          rows: [['Asam', 'tetap merah', 'menjadi merah'], ['Basa', 'menjadi biru', 'tetap biru'], ['Netral', 'tetap merah', 'tetap biru']],
        }],
      },
      {
        title: 'Contoh di rumah',
        text: 'Banyak bahan di rumah bisa dikelompokkan menurut sifatnya.',
        blocks: [{
          kind: 'examples', label: 'Kelompokkan bahan',
          items: [
            { tag: 'Asam', text: 'Cuka, air jeruk, air tomat, kopi.' },
            { tag: 'Netral', text: 'Air murni.' },
            { tag: 'Basa', text: 'Air sabun, larutan pasta gigi.' },
          ],
        }],
      },
      {
        title: 'Aman saat praktikum',
        text: 'Uji larutan hanya **bersama guru** dan dengan alat yang tepat.',
        blocks: [{
          kind: 'checklist', label: 'Aturan aman',
          items: [
            { title: 'Jangan mencicipi atau menghirup langsung' },
            { title: 'Pakai kacamata dan sarung tangan bila tersedia' },
            { title: 'Cuci tangan setelah praktikum' },
          ],
        }],
      },
    ],
  },
  'sma-bahasa-indonesia': {
    summary: 'Menulis kalimat yang **hemat kata**, **jelas**, dan tidak ambigu.',
    short: 'Kalimat efektif',
    quiz: [
      { prompt: 'Manakah kalimat yang efektif?' },
      { prompt: 'Kata yang berlebihan dalam kalimat ini adalah ...', example: { label: 'Kalimat', text: 'Kami naik ke atas panggung.' } },
      { prompt: 'Ciri kalimat efektif adalah ...' },
      { prompt: 'Perbaikan yang tepat untuk kalimat ini adalah ...', example: { label: 'Kalimat', text: 'Di sekolah kami mengadakan pentas seni.' } },
    ],
    steps: [
      {
        title: 'Ciri kalimat efektif',
        text: 'Kalimat efektif menyampaikan maksud dengan tepat: **subjek dan predikat jelas**, **hemat kata**, **logis**, dan **tidak bermakna ganda**.',
        blocks: [{
          kind: 'examples', label: 'Contoh kalimat efektif',
          items: [{ tag: 'S + P + O', text: 'Siswa kelas X membersihkan taman.', note: 'Subjek: siswa kelas X. Predikat: membersihkan. Objek: taman.' }],
        }],
      },
      {
        title: 'Hemat kata',
        text: 'Hindari kata yang **maknanya diulang**.',
        blocks: [{
          kind: 'compare',
          bad: { title: 'Boros', items: ['para siswa-siswa', 'naik ke atas', 'sangat indah sekali', 'agar supaya'] },
          good: { title: 'Hemat', items: ['para siswa', 'naik', 'sangat indah', 'agar'] },
        }],
      },
      {
        title: 'Hati-hati dengan kata depan',
        text: 'Kata depan seperti **di**, **bagi**, atau **dalam** di awal kalimat bisa membuat subjek kabur.',
        blocks: [{
          kind: 'compare',
          bad: { title: 'Subjek kabur', items: ['Di sekolah kami mengadakan lomba.', 'Bagi siswa yang terlambat harus lapor.'] },
          good: { title: 'Subjek jelas', items: ['Sekolah kami mengadakan lomba.', 'Siswa yang terlambat harus lapor.'] },
        }],
      },
      {
        title: 'Periksa kalimatmu',
        text: 'Pakai daftar singkat ini sebelum mengumpulkan tulisan.',
        blocks: [{
          kind: 'checklist', label: 'Cek dalam 4 langkah',
          items: [
            { title: 'Temukan subjeknya', text: 'Siapa atau apa yang dibicarakan?' },
            { title: 'Temukan predikatnya', text: 'Apa yang dilakukan subjek?' },
            { title: 'Coret kata yang maknanya diulang' },
            { title: 'Baca ulang', text: 'Apakah kalimatmu bisa dimaknai dua cara?' },
          ],
        }],
      },
    ],
  },
  'sma-bahasa-inggris': {
    summary: 'Kalimat yang fokus pada **hasil**, bukan **pelaku**.',
    short: 'Passive voice',
    quiz: [
      { prompt: 'The passive form of this sentence is ...', example: { label: 'Active sentence', text: 'Rina writes a letter.' } },
      { prompt: 'Complete the sentence:', example: { label: 'Sentence', text: 'The windows ___ cleaned yesterday.' } },
      { prompt: 'The V3 form of "build" is ...' },
      { prompt: 'Which sentence is passive?' },
    ],
    steps: [
      {
        title: 'Kapan memakai kalimat pasif?',
        text: 'Kalimat pasif dipakai saat **hasil atau objek lebih penting** daripada pelakunya.',
        blocks: [{
          kind: 'examples', label: 'Bandingkan fokusnya',
          items: [
            { tag: 'Aktif', text: 'Rina writes a letter.', note: 'Fokus pada pelaku: Rina.' },
            { tag: 'Pasif', text: 'A letter is written by Rina.', note: 'Fokus pada hasil: surat.' },
          ],
        }],
      },
      {
        title: 'Rumus kalimat pasif',
        text: 'Polanya **be + V3**. Pilih bentuk be sesuai waktu dan jumlah subjek.',
        blocks: [
          { kind: 'formula', label: 'Rumus', formula: 'S + be + V3 (+ by ...)' },
          {
            kind: 'table', label: 'Bentuk be',
            head: ['Waktu', 'Tunggal', 'Jamak', 'Contoh'],
            rows: [['Present', 'is', 'are', 'The room is cleaned.'], ['Past', 'was', 'were', 'The windows were cleaned.']],
          },
        ],
      },
      {
        title: 'Mengubah aktif ke pasif',
        text: 'Ikuti langkah berikut. Pelaku boleh ditulis dengan **by**, boleh juga dihilangkan.',
        blocks: [{
          kind: 'solve',
          steps: [
            { title: 'Kalimat aktif', formula: 'Rina writes a letter.' },
            { title: 'Objek jadi subjek', formula: 'A letter ...' },
            { title: 'Tambah be + V3', formula: 'A letter is written' },
            { title: 'Tambah pelaku (boleh)', formula: 'A letter is written by Rina.' },
          ],
          check: 'Present tense dan subjek tunggal, jadi be = is.',
        }],
      },
      {
        title: 'Kata kerja tidak beraturan',
        text: 'Beberapa kata kerja punya **V3 tidak beraturan**. Hafalkan yang sering dipakai.',
        blocks: [{
          kind: 'table', label: 'V1, V2, V3',
          head: ['V1', 'V2', 'V3'],
          rows: [['build', 'built', 'built'], ['write', 'wrote', 'written'], ['eat', 'ate', 'eaten'], ['make', 'made', 'made'], ['take', 'took', 'taken']],
        }],
      },
    ],
  },
  'sma-keamanan-digital': {
    summary: 'Mengenali **tanda bahaya** dan **langkah aman** saat diancam.',
    short: 'Keamanan digital',
    quiz: [
      { prompt: 'Langkah yang tepat adalah ...', example: { label: 'Pesan yang diterima (contoh fiktif)', text: 'Kirim uang sekarang, atau fotomu kusebar.' } },
      { prompt: 'Jika seseorang menjadi korban pemerasan online, siapa yang salah?' },
      { prompt: 'Mengapa sebaiknya tidak mengirim foto pribadi, bahkan ke orang dekat?' },
      { prompt: 'Pola percakapan ini adalah ...', example: { label: 'Situasi', text: 'Akun baru cepat akrab, lalu meminta pindah ke aplikasi lain dan meminta foto.' } },
    ],
    steps: [
      {
        title: 'Apa itu pemerasan online?',
        text: 'Pemerasan online terjadi saat seseorang **mengancam menyebarkan foto atau informasi pribadimu** kecuali kamu menuruti permintaannya, misalnya mengirim uang atau foto lain.',
        blocks: [{ kind: 'tip', text: 'Ini **kesalahan pelaku, bukan kamu**. Kamu berhak dibantu tanpa disalahkan.' }],
      },
      {
        title: 'Kenali tanda bahaya',
        text: 'Pelaku sering memakai pola yang sama. Perhatikan contoh percakapan fiktif ini.',
        blocks: [{
          kind: 'chat', label: 'Contoh percakapan (fiktif)',
          messages: [
            { from: 'them', text: 'Hai, kamu keren banget. Kayaknya kita cocok ya.', flag: 'Cepat akrab dan memuji berlebihan' },
            { from: 'them', text: 'Pindah ke aplikasi lain yuk, biar lebih privat.', flag: 'Meminta pindah aplikasi' },
            { from: 'them', text: 'Kirim fotomu dong, cuma buat aku kok.', flag: 'Meminta foto pribadi' },
            { from: 'me', text: 'Aku nggak mau. Aku berhenti di sini.' },
          ],
        }],
      },
      {
        title: 'Langkah aman',
        text: 'Kalau kamu diancam, **jangan menuruti** dan lakukan langkah ini.',
        blocks: [{
          kind: 'checklist', label: 'Urutan langkah',
          items: [
            { title: 'Jangan menuruti dan jangan mengirim apa pun lagi' },
            { title: 'Simpan bukti', text: 'Tangkapan layar pesan, nama akun, dan tanggalnya.' },
            { title: 'Blokir dan laporkan akunnya', text: 'Lewat fitur lapor di platform.' },
            { title: 'Ceritakan ke orang dewasa tepercaya', text: 'Orang tua, wali, atau guru BK.' },
          ],
        }],
      },
      {
        title: 'Kalau temanmu yang mengalami',
        text: 'Dengarkan tanpa menyalahkan. Kalimat sederhana bisa sangat membantu.',
        blocks: [{
          kind: 'examples', label: 'Contoh kalimat dukungan',
          items: [
            { tag: 'Menguatkan', text: '"Ini bukan salahmu."' },
            { tag: 'Praktis', text: '"Kita simpan buktinya dulu, ya."' },
            { tag: 'Mencari bantuan', text: '"Ayo cerita ke orang dewasa yang kamu percaya. Aku temani."' },
          ],
        }],
      },
    ],
  },
  'sma-relasi-sehat': {
    summary: 'Relasi yang **saling menghormati**, bukan **mengontrol**.',
    short: 'Relasi sehat',
    quiz: [
      { prompt: 'Tanda relasi yang tidak sehat adalah ...' },
      { prompt: 'Persetujuan (consent) yang benar adalah ...' },
      { prompt: 'Respons yang mendukung adalah ...', example: { label: 'Temanmu bercerita', text: 'Pacarku marah tiap aku main sama teman lain. Dia juga minta memeriksa HP-ku.' } },
      { prompt: 'Menolak ajakan yang membuatmu tidak nyaman adalah ...' },
    ],
    steps: [
      {
        title: 'Ciri relasi sehat',
        text: 'Relasi yang sehat, baik pertemanan maupun pacaran, berisi **rasa hormat**, **kejujuran**, dan **kebebasan**.',
        blocks: [{
          kind: 'checklist', label: 'Relasi sehat berarti',
          items: [
            { title: 'Saling menghormati pendapat' },
            { title: 'Jujur tentang perasaan' },
            { title: 'Tetap bebas punya teman dan kegiatan' },
            { title: 'Privasi masing-masing dihargai' },
          ],
        }],
      },
      {
        title: 'Sehat atau tidak sehat?',
        text: 'Kontrol sering disamarkan sebagai **tanda sayang**. Bandingkan contohnya.',
        blocks: [{
          kind: 'compare',
          bad: { title: 'Tidak sehat', items: ['Memeriksa HP dan meminta kata sandi', 'Melarang bertemu teman', 'Mengancam atau merendahkan', 'Memaksa melakukan sesuatu'] },
          good: { title: 'Sehat', items: ['Percaya dan menghargai privasi', 'Senang kamu punya teman', 'Berbicara dengan hormat', 'Menerima saat kamu menolak'] },
        }],
      },
      {
        title: 'Persetujuan',
        text: 'Persetujuan harus **sukarela** dan **bisa ditarik kapan saja**.',
        blocks: [
          {
            kind: 'compare',
            bad: { title: 'Bukan persetujuan', items: ['Diam', 'Takut atau terpaksa', '"Dulu kan sudah mau"'] },
            good: { title: 'Persetujuan', items: ['Sukarela dan jelas', 'Boleh berubah pikiran', 'Dihormati saat menolak'] },
          },
          { kind: 'tip', text: 'Menolak hal yang membuatmu tidak nyaman adalah **hakmu**, tanpa perlu alasan panjang.' },
        ],
      },
    ],
  },
};

// Steps for a lesson. Every lesson has its own steps; the material paragraphs are a fallback only.
export function stepsFor(id: LessonId, material: string[]): LessonStep[] {
  return lessonViews[id]?.steps ?? material.map((text, i) => ({ title: `Bagian ${i + 1}`, text }));
}
