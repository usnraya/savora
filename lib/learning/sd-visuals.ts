// Picture examples for SD lessons, drawn in code (no image files). Each one sits under the lesson
// step it explains (`after` is the 0-based step index). Emoji are decoration only: every visual also
// has text labels and a caption, so it reads the same with a screen reader.
import type { QuizId } from './content';

export type Tone = 'sun' | 'sky' | 'mint' | 'peach' | 'lilac' | 'rose';
type Item = { emoji: string; text: string };

export type SdVisual =
  | { kind: 'add'; emoji: string; a: number; b: number; unit: string }
  | { kind: 'sub'; emoji: string; total: number; take: number; unit: string }
  | { kind: 'groups'; mode: 'kali' | 'bagi'; emoji: string; groups: number; each: number; unit: string; holder: string }
  | { kind: 'fraction'; items: { num: number; den: number }[] }
  | { kind: 'grid100'; filled: number }
  | { kind: 'place'; numbers: number[] }
  | { kind: 'box'; p: number; l: number; t: number; name: string }
  | { kind: 'chain'; items: (Item & { note?: string })[] }
  | { kind: 'tiles'; items: (Item & { title: string; tone: Tone })[] }
  | { kind: 'sort'; left: { title: string; emoji: string; tone: Tone; items: Item[] }; right: { title: string; emoji: string; tone: Tone; items: Item[] } }
  | { kind: 'syllables'; words: { emoji: string; parts: string[]; join?: boolean }[] }
  | { kind: 'sentences'; items: { text: string; mark: '.' | '?' | '!'; use: string }[] }
  | { kind: 'paragraph'; sentences: { text: string; main?: boolean }[] }
  | { kind: 'pairs'; sign: '=' | '↔'; items: [string, string][] }
  | { kind: 'solar' }
  | { kind: 'breath' };

export type SdVisualAt = { after: number; title: string; caption: string; visual: SdVisual };

export const sdVisuals: Record<QuizId, SdVisualAt[]> = {
  matematika: [
    { after: 0, title: 'Lihat gambarnya', caption: '25 dari 100 kotak diwarnai. Itu 25%, sama dengan 1/4.', visual: { kind: 'grid100', filled: 25 } },
    { after: 1, title: 'Pecahan jadi persen', caption: 'Setengah lingkaran = 50%, seperempat = 25%, tiga perempat = 75%.', visual: { kind: 'fraction', items: [{ num: 1, den: 2 }, { num: 1, den: 4 }, { num: 3, den: 4 }] } },
  ],
  'bahasa-indonesia': [
    { after: 1, title: 'Cari ide pokoknya', caption: 'Kalimat pertama adalah ide pokok. Dua kalimat lain menjelaskannya.', visual: { kind: 'paragraph', sentences: [{ text: 'Perpustakaan sekolah nyaman untuk membaca.', main: true }, { text: 'Raknya rapi.' }, { text: 'Ruangannya terang dan sejuk.' }] } },
  ],
  ipa: [
    { after: 2, title: 'Tiga peran makhluk hidup', caption: 'Produsen membuat makanan, konsumen memakan makhluk lain, pengurai menyuburkan tanah.', visual: { kind: 'tiles', items: [{ emoji: '🌳', title: 'Produsen', text: 'Tumbuhan membuat makanan sendiri', tone: 'mint' }, { emoji: '🐄', title: 'Konsumen', text: 'Hewan memakan makhluk lain', tone: 'sun' }, { emoji: '🍄', title: 'Pengurai', text: 'Jamur dan bakteri', tone: 'peach' }] } },
    { after: 2, title: 'Rantai makanan', caption: 'Padi dimakan tikus, tikus dimakan ular.', visual: { kind: 'chain', items: [{ emoji: '🌾', text: 'Padi', note: 'produsen' }, { emoji: '🐭', text: 'Tikus', note: 'konsumen' }, { emoji: '🐍', text: 'Ular', note: 'konsumen' }] } },
  ],
  ips: [
    { after: 0, title: 'Kenalan dengan ASEAN', caption: 'ASEAN berdiri pada 8 Agustus 1967 di Bangkok, Thailand.', visual: { kind: 'tiles', items: [{ emoji: '📅', title: '8 Agustus 1967', text: 'Hari berdirinya ASEAN', tone: 'sky' }, { emoji: '📍', title: 'Bangkok', text: 'Kota tempat ASEAN berdiri', tone: 'sun' }, { emoji: '🤝', title: 'Asia Tenggara', text: 'Negara-negara yang bekerja sama', tone: 'mint' }] } },
    { after: 1, title: 'Tetangga di darat', caption: 'Indonesia berbatasan darat dengan tiga negara.', visual: { kind: 'tiles', items: [{ emoji: '🌴', title: 'Malaysia', text: 'Di Pulau Kalimantan', tone: 'mint' }, { emoji: '🏝️', title: 'Papua Nugini', text: 'Di Pulau Papua', tone: 'sky' }, { emoji: '⛰️', title: 'Timor Leste', text: 'Di Pulau Timor', tone: 'peach' }] } },
  ],
  ppkn: [
    { after: 1, title: 'Hak dan kewajiban', caption: 'Hak adalah yang boleh kita terima. Kewajiban adalah yang harus kita lakukan.', visual: { kind: 'sort', left: { title: 'Hak', emoji: '🎁', tone: 'sky', items: [{ emoji: '📚', text: 'Mendapat pendidikan' }, { emoji: '🛡️', text: 'Mendapat perlindungan' }, { emoji: '⚽', text: 'Punya waktu bermain' }] }, right: { title: 'Kewajiban', emoji: '✅', tone: 'mint', items: [{ emoji: '📋', text: 'Menaati tata tertib' }, { emoji: '🙏', text: 'Menghormati orang lain' }, { emoji: '🧹', text: 'Menjaga kebersihan kelas' }] } } },
    { after: 2, title: 'Lambang lima sila', caption: 'Setiap sila Pancasila punya lambang di perisai Garuda.', visual: { kind: 'tiles', items: [{ emoji: '⭐', title: 'Sila 1', text: 'Ketuhanan Yang Maha Esa', tone: 'sun' }, { emoji: '🔗', title: 'Sila 2', text: 'Kemanusiaan yang adil dan beradab', tone: 'sky' }, { emoji: '🌳', title: 'Sila 3', text: 'Persatuan Indonesia', tone: 'mint' }, { emoji: '🐂', title: 'Sila 4', text: 'Kerakyatan dan musyawarah', tone: 'peach' }, { emoji: '🌾', title: 'Sila 5', text: 'Keadilan sosial', tone: 'lilac' }] } },
  ],
  'keamanan-digital': [
    { after: 0, title: 'Rahasiakan atau boleh dibagikan?', caption: 'Informasi yang bisa membuat orang menemukanmu harus dirahasiakan.', visual: { kind: 'sort', left: { title: 'Rahasiakan', emoji: '🔒', tone: 'rose', items: [{ emoji: '🏠', text: 'Alamat rumah' }, { emoji: '🔑', text: 'Kata sandi dan PIN' }, { emoji: '📞', text: 'Nomor telepon' }, { emoji: '🏫', text: 'Nama sekolah' }] }, right: { title: 'Boleh dibagikan', emoji: '👍', tone: 'mint', items: [{ emoji: '🎨', text: 'Hobi menggambar' }, { emoji: '🐱', text: 'Hewan favorit' }, { emoji: '⭐', text: 'Nama samaran' }] } } },
  ],
  pertemanan: [
    { after: 2, title: 'Kalau kamu melihat perundungan', caption: 'Jangan ikut mengejek, temani temanmu, lalu minta bantuan orang dewasa.', visual: { kind: 'chain', items: [{ emoji: '🙅', text: 'Jangan ikut mengejek' }, { emoji: '🤝', text: 'Temani temanmu' }, { emoji: '🙋', text: 'Minta bantuan orang dewasa' }] } },
  ],
  berhitung: [
    { after: 0, title: 'Menambah', caption: '2 apel ditambah 3 apel sama dengan 5 apel.', visual: { kind: 'add', emoji: '🍎', a: 2, b: 3, unit: 'apel' } },
    { after: 1, title: 'Mengurangi', caption: 'Ada 5 balon. 2 balon terbang. Sisa 3 balon.', visual: { kind: 'sub', emoji: '🎈', total: 5, take: 2, unit: 'balon' } },
  ],
  membaca: [
    { after: 1, title: 'Potong jadi suku kata', caption: 'bo-la, ma-ta, ru-mah.', visual: { kind: 'syllables', words: [{ emoji: '⚽', parts: ['bo', 'la'] }, { emoji: '👀', parts: ['ma', 'ta'] }, { emoji: '🏠', parts: ['ru', 'mah'] }] } },
    { after: 2, title: 'Gabungkan', caption: 'ku ditambah da menjadi kuda.', visual: { kind: 'syllables', words: [{ emoji: '🐴', parts: ['ku', 'da'], join: true }, { emoji: '📖', parts: ['bu', 'ku'], join: true }] } },
  ],
  tubuhku: [
    { after: 1, title: 'Ingat tiga langkah', caption: 'Bilang tidak, pergi ke tempat ramai, lalu cerita.', visual: { kind: 'chain', items: [{ emoji: '✋', text: 'Tidak!' }, { emoji: '🏃', text: 'Pergi!' }, { emoji: '🗣️', text: 'Cerita!' }] } },
  ],
  berbagi: [
    { after: 2, title: 'Candaan atau ejekan?', caption: 'Candaan membuat semua tertawa. Ejekan membuat seseorang sedih.', visual: { kind: 'sort', left: { title: 'Candaan', emoji: '😄', tone: 'mint', items: [{ emoji: '🤗', text: 'Semua ikut tertawa' }, { emoji: '🛑', text: 'Berhenti kalau ada yang tidak suka' }] }, right: { title: 'Ejekan', emoji: '😢', tone: 'rose', items: [{ emoji: '🔁', text: 'Terus diulang' }, { emoji: '💔', text: 'Membuat teman sedih' }] } } },
  ],
  perkalian: [
    { after: 0, title: 'Kelompok yang sama besar', caption: '3 kelompok, tiap kelompok 4 kue. 4 + 4 + 4 = 12.', visual: { kind: 'groups', mode: 'kali', emoji: '🍪', groups: 3, each: 4, unit: 'kue', holder: 'kelompok' } },
    { after: 2, title: 'Hitung kuenya', caption: '2 piring, tiap piring 5 kue. 2 × 5 = 10 kue.', visual: { kind: 'groups', mode: 'kali', emoji: '🧁', groups: 2, each: 5, unit: 'kue', holder: 'piring' } },
  ],
  cerita: [
    { after: 2, title: 'Bagian-bagian cerita', caption: 'Dari cerita Dompet di halaman: tokoh, latar, dan pesannya.', visual: { kind: 'tiles', items: [{ emoji: '👧', title: 'Tokoh', text: 'Dina dan Bu Rina', tone: 'peach' }, { emoji: '🏫', title: 'Latar', text: 'Halaman sekolah, esok harinya', tone: 'sky' }, { emoji: '💛', title: 'Pesan', text: 'Kembalikan barang yang bukan milikmu', tone: 'sun' }] } },
  ],
  'wujud-benda': [
    { after: 2, title: 'Tiga wujud benda', caption: 'Padat bentuknya tetap, cair mengikuti wadah, gas mengisi ruang.', visual: { kind: 'tiles', items: [{ emoji: '🧊', title: 'Padat', text: 'Bentuknya tetap', tone: 'sky' }, { emoji: '💧', title: 'Cair', text: 'Mengikuti wadah', tone: 'mint' }, { emoji: '🎈', title: 'Gas', text: 'Mengisi seluruh ruang', tone: 'lilac' }] } },
    { after: 2, title: 'Berubah wujud', caption: 'Es batu di luar kulkas mencair menjadi air.', visual: { kind: 'chain', items: [{ emoji: '🧊', text: 'Es batu', note: 'padat' }, { emoji: '☀️', text: 'Kena udara hangat' }, { emoji: '💧', text: 'Air', note: 'cair' }] } },
  ],
  'panca-indra': [
    { after: 1, title: 'Lima indraku', caption: 'Mata, telinga, hidung, lidah, dan kulit.', visual: { kind: 'tiles', items: [{ emoji: '👁️', title: 'Mata', text: 'Melihat', tone: 'sky' }, { emoji: '👂', title: 'Telinga', text: 'Mendengar', tone: 'sun' }, { emoji: '👃', title: 'Hidung', text: 'Mencium bau', tone: 'peach' }, { emoji: '👅', title: 'Lidah', text: 'Merasakan rasa', tone: 'rose' }, { emoji: '✋', title: 'Kulit', text: 'Meraba', tone: 'mint' }] } },
  ],
  perasaanku: [
    { after: 0, title: 'Semua perasaan boleh', caption: 'Senang, sedih, marah, dan takut adalah perasaan yang wajar.', visual: { kind: 'tiles', items: [{ emoji: '😊', title: 'Senang', text: 'Hatiku hangat', tone: 'sun' }, { emoji: '😢', title: 'Sedih', text: 'Ingin menangis', tone: 'sky' }, { emoji: '😠', title: 'Marah', text: 'Dadaku panas', tone: 'rose' }, { emoji: '😨', title: 'Takut', text: 'Jantung berdebar', tone: 'lilac' }] } },
    { after: 1, title: 'Ayo tarik napas', caption: 'Tarik napas sambil hitung 1 sampai 4, lalu embuskan pelan-pelan.', visual: { kind: 'breath' } },
  ],
  'nilai-tempat': [
    { after: 0, title: 'Lihat puluhan dan satuannya', caption: '34 adalah 3 batang puluhan dan 4 kotak satuan.', visual: { kind: 'place', numbers: [34] } },
    { after: 1, title: 'Bandingkan', caption: '52 punya 5 puluhan, 48 hanya 4 puluhan. Jadi 52 lebih besar.', visual: { kind: 'place', numbers: [52, 48] } },
  ],
  kalimat: [
    { after: 1, title: 'Tiga tanda baca', caption: 'Titik memberi tahu, tanda tanya bertanya, tanda seru mengajak.', visual: { kind: 'sentences', items: [{ text: 'Adik minum susu', mark: '.', use: 'Memberi tahu' }, { text: 'Kamu sudah makan', mark: '?', use: 'Bertanya' }, { text: 'Ayo kita belajar', mark: '!', use: 'Mengajak' }] } },
  ],
  aturan: [
    { after: 1, title: 'Aturan di mana saja', caption: 'Ada aturan di rumah dan di sekolah.', visual: { kind: 'sort', left: { title: 'Di rumah', emoji: '🏠', tone: 'peach', items: [{ emoji: '🧸', text: 'Merapikan mainan' }, { emoji: '🍽️', text: 'Membantu pekerjaan kecil' }, { emoji: '🛏️', text: 'Tidur tepat waktu' }] }, right: { title: 'Di sekolah', emoji: '🏫', tone: 'sky', items: [{ emoji: '⏰', text: 'Datang tepat waktu' }, { emoji: '🚶', text: 'Antre dengan tertib' }, { emoji: '🗑️', text: 'Buang sampah di tempatnya' }] } } },
  ],
  rahasia: [
    { after: 1, title: 'Rahasia baik atau buruk?', caption: 'Rahasia buruk harus diceritakan ke orang dewasa tepercaya.', visual: { kind: 'sort', left: { title: 'Rahasia baik', emoji: '🎁', tone: 'mint', items: [{ emoji: '🎂', text: 'Kejutan ulang tahun' }, { emoji: '💐', text: 'Hadiah untuk Ibu' }] }, right: { title: 'Rahasia buruk', emoji: '🗣️', tone: 'rose', items: [{ emoji: '😨', text: 'Membuatmu takut' }, { emoji: '🤐', text: '"Nanti kamu dimarahi"' }] } } },
  ],
  'minta-tolong': [
    { after: 1, title: 'Lingkaran amanku', caption: 'Pilih paling sedikit tiga orang dewasa tepercaya.', visual: { kind: 'tiles', items: [{ emoji: '🏠', title: 'Di rumah', text: 'Orang tua atau wali', tone: 'peach' }, { emoji: '🏫', title: 'Di sekolah', text: 'Wali kelas atau guru', tone: 'sky' }, { emoji: '⭐', title: 'Satu lagi', text: 'Kakak dewasa atau kerabat', tone: 'sun' }] } },
  ],
  'aman-online': [
    { after: 0, title: 'Pilih nama samaran', caption: 'Nama samaran tidak memberi tahu siapa dan di mana kamu.', visual: { kind: 'sort', left: { title: 'Aman dipakai', emoji: '👍', tone: 'mint', items: [{ emoji: '⭐', text: 'BintangBiru' }, { emoji: '🦊', text: 'RubahCerdas' }] }, right: { title: 'Jangan dipakai', emoji: '🚫', tone: 'rose', items: [{ emoji: '🪪', text: 'Nama lengkap' }, { emoji: '🏫', text: 'Nama sekolah' }] } } },
    { after: 2, title: 'Ada pesan aneh?', caption: 'Berhenti membalas, tunjukkan ke orang dewasa, lalu blokir dan laporkan.', visual: { kind: 'chain', items: [{ emoji: '🛑', text: 'Berhenti membalas' }, { emoji: '🙋', text: 'Tunjukkan ke orang dewasa' }, { emoji: '🚫', text: 'Blokir dan laporkan' }] } },
  ],
  pembagian: [
    { after: 0, title: 'Membagi rata', caption: '12 permen dibagi rata ke 3 kantong. Tiap kantong dapat 4.', visual: { kind: 'groups', mode: 'bagi', emoji: '🍬', groups: 3, each: 4, unit: 'permen', holder: 'kantong' } },
    { after: 2, title: 'Bagi ke piring', caption: '15 kue dibagi rata ke 5 piring. Tiap piring 3 kue.', visual: { kind: 'groups', mode: 'bagi', emoji: '🍩', groups: 5, each: 3, unit: 'kue', holder: 'piring' } },
  ],
  sinonim: [
    { after: 0, title: 'Kata yang artinya sama', caption: 'Pandai sama dengan pintar. Gembira sama dengan senang.', visual: { kind: 'pairs', sign: '=', items: [['pandai', 'pintar'], ['gembira', 'senang'], ['indah', 'cantik']] } },
    { after: 1, title: 'Kata yang berlawanan', caption: 'Besar lawannya kecil. Cepat lawannya lambat.', visual: { kind: 'pairs', sign: '↔', items: [['besar', 'kecil'], ['cepat', 'lambat'], ['siang', 'malam']] } },
  ],
  gaya: [
    { after: 0, title: 'Dorong dan tarik', caption: 'Mendorong pintu dan menarik laci sama-sama memberi gaya.', visual: { kind: 'tiles', items: [{ emoji: '🚪', title: 'Dorongan', text: 'Mendorong pintu', tone: 'sky' }, { emoji: '🗄️', title: 'Tarikan', text: 'Menarik laci', tone: 'peach' }] } },
    { after: 2, title: 'Macam-macam gaya', caption: 'Gaya otot, gaya magnet, dan gaya gravitasi.', visual: { kind: 'tiles', items: [{ emoji: '💪', title: 'Gaya otot', text: 'Dari tubuh kita', tone: 'peach' }, { emoji: '🧲', title: 'Gaya magnet', text: 'Menarik benda dari besi', tone: 'rose' }, { emoji: '🍎', title: 'Gaya gravitasi', text: 'Membuat benda jatuh', tone: 'mint' }] } },
  ],
  keragaman: [
    { after: 1, title: 'Budaya dari berbagai daerah', caption: 'Tari Saman dari Aceh, Tari Kecak dari Bali, Rumah Gadang dari Sumatra Barat.', visual: { kind: 'tiles', items: [{ emoji: '💃', title: 'Tari Saman', text: 'Aceh', tone: 'sun' }, { emoji: '🔥', title: 'Tari Kecak', text: 'Bali', tone: 'peach' }, { emoji: '🏠', title: 'Rumah Gadang', text: 'Sumatra Barat', tone: 'mint' }] } },
  ],
  'jejak-digital': [
    { after: 1, title: 'Tiga pertanyaan sebelum mengunggah', caption: 'Kalau salah satu jawabannya "tidak", jangan diunggah.', visual: { kind: 'tiles', items: [{ emoji: '🛡️', title: 'Apakah aman?', text: 'Tidak ada alamat atau nama sekolah', tone: 'sky' }, { emoji: '💛', title: 'Apakah baik?', text: 'Tidak menyakiti orang lain', tone: 'sun' }, { emoji: '👀', title: 'Apakah aku rela?', text: 'Semua orang boleh melihatnya', tone: 'lilac' }] } },
  ],
  'berani-bersuara': [
    { after: 1, title: 'Cara aman membantu', caption: 'Pilih cara yang aman, lalu beri tahu orang dewasa.', visual: { kind: 'tiles', items: [{ emoji: '🤝', title: 'Temani', text: 'Duduk di sebelahnya', tone: 'mint' }, { emoji: '🚶', title: 'Ajak pergi', text: '"Yuk, main di sana."', tone: 'sky' }, { emoji: '✋', title: 'Bilang berhenti', text: '"Itu tidak lucu."', tone: 'peach' }, { emoji: '🙋', title: 'Beri tahu', text: 'Orang dewasa tepercaya', tone: 'sun' }] } },
    { after: 2, title: 'Mengadu atau melapor?', caption: 'Melapor bertujuan membuat orang aman.', visual: { kind: 'sort', left: { title: 'Mengadu', emoji: '😈', tone: 'rose', items: [{ emoji: '👉', text: 'Supaya orang kena masalah' }] }, right: { title: 'Melapor', emoji: '🛡️', tone: 'mint', items: [{ emoji: '💚', text: 'Supaya orang aman' }] } } },
  ],
  'bangun-ruang': [
    { after: 1, title: 'Kubus', caption: 'Kubus dengan sisi 4 cm. Volume = 4 × 4 × 4 = 64 cm³.', visual: { kind: 'box', p: 4, l: 4, t: 4, name: 'Kubus' } },
    { after: 2, title: 'Balok kotak pensil', caption: 'Volume = 10 × 4 × 3 = 120 cm³.', visual: { kind: 'box', p: 10, l: 4, t: 3, name: 'Balok' } },
  ],
  'fakta-opini': [
    { after: 0, title: 'Fakta atau opini?', caption: 'Fakta bisa dibuktikan. Opini adalah pendapat seseorang.', visual: { kind: 'sort', left: { title: 'Fakta', emoji: '🔍', tone: 'sky', items: [{ emoji: '🚩', text: 'Bendera Indonesia berwarna merah putih.' }, { emoji: '📅', text: 'Satu minggu ada tujuh hari.' }] }, right: { title: 'Opini', emoji: '💬', tone: 'lilac', items: [{ emoji: '🍦', text: 'Menurutku es krim cokelat paling enak.' }, { emoji: '🌳', text: 'Sebaiknya kita bermain di taman.' }] } } },
    { after: 1, title: 'Ciri-ciri hoaks', caption: 'Hati-hati kalau kamu melihat tanda-tanda ini.', visual: { kind: 'tiles', items: [{ emoji: '📢', title: 'Judul heboh', text: '"GAWAT!!!"', tone: 'rose' }, { emoji: '🔁', title: 'Disuruh menyebar', text: '"Sebarkan sekarang!"', tone: 'peach' }, { emoji: '❓', title: 'Sumber tidak jelas', text: 'Tidak tahu dari siapa', tone: 'lilac' }] } },
  ],
  'tata-surya': [
    { after: 0, title: 'Matahari dan delapan planet', caption: 'Urutan dari yang paling dekat dengan Matahari. Ukuran planet tidak sebenarnya.', visual: { kind: 'solar' } },
    { after: 2, title: 'Rotasi dan revolusi', caption: 'Rotasi membuat siang dan malam. Revolusi membuat satu tahun.', visual: { kind: 'tiles', items: [{ emoji: '🔄', title: 'Rotasi', text: 'Berputar pada poros, sekitar 24 jam', tone: 'sky' }, { emoji: '☀️', title: 'Revolusi', text: 'Mengelilingi Matahari, sekitar 365 hari', tone: 'sun' }] } },
  ],
  'kenalan-online': [
    { after: 1, title: 'Tanda bahaya', caption: 'Kalau kenalan melakukan ini, berhenti membalas dan cerita.', visual: { kind: 'tiles', items: [{ emoji: '🎁', title: 'Terlalu baik', text: 'Sering memuji dan memberi hadiah', tone: 'sun' }, { emoji: '📷', title: 'Minta foto', text: 'Meminta fotomu', tone: 'rose' }, { emoji: '🤫', title: '"Rahasia berdua"', text: 'Memintamu tidak bercerita', tone: 'lilac' }, { emoji: '📍', title: 'Ajak bertemu', text: 'Diam-diam tanpa orang tua', tone: 'peach' }] } },
    { after: 2, title: 'Kalau sudah terlanjur', caption: 'Itu bukan salahmu. Simpan bukti, cerita, lalu blokir bersama orang dewasa.', visual: { kind: 'chain', items: [{ emoji: '💾', text: 'Simpan bukti' }, { emoji: '🗣️', text: 'Cerita ke orang dewasa' }, { emoji: '🚫', text: 'Blokir dan laporkan' }] } },
  ],
};
