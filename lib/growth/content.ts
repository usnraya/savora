// Interest areas follow the six Holland (RIASEC) types. This is a self-reflection aid, not a psychological test.
export const areas = [
  { key: 'praktis', name: 'Praktis dan teknis', text: 'Suka membuat, memperbaiki, dan bekerja dengan alat atau alam.' },
  { key: 'investigatif', name: 'Meneliti dan menganalisis', text: 'Suka bertanya mengapa, memecahkan masalah, dan mencari pola.' },
  { key: 'artistik', name: 'Kreatif dan ekspresif', text: 'Suka menciptakan, menulis, mendesain, atau tampil.' },
  { key: 'sosial', name: 'Membantu dan mengajar', text: 'Suka mendampingi, menjelaskan, dan bekerja bersama orang.' },
  { key: 'enterprising', name: 'Memimpin dan mengajak', text: 'Suka mengambil inisiatif, meyakinkan, dan memulai sesuatu.' },
  { key: 'konvensional', name: 'Mengatur dan merapikan', text: 'Suka sistem, data, jadwal, dan pekerjaan yang terstruktur.' },
] as const;
export type AreaKey = (typeof areas)[number]['key'];

// Statement i (0-based) belongs to area i % 6. The database uses the same rule to compute scores.
export const statements = [
  'Aku senang membuat atau memperbaiki sesuatu dengan tanganku.',
  'Aku penasaran mencari tahu mengapa sesuatu bisa terjadi.',
  'Aku senang menggambar, menulis, atau membuat karya.',
  'Aku senang menjelaskan sesuatu kepada temanku.',
  'Aku berani memulai kegiatan dan mengajak orang lain.',
  'Aku senang merapikan jadwal, catatan, atau data.',
  'Aku nyaman bekerja dengan peralatan atau di luar ruangan.',
  'Aku senang memecahkan soal yang butuh banyak pemikiran.',
  'Aku suka mencoba gaya, musik, atau ide yang baru dan berbeda.',
  'Aku senang menemani teman yang sedang kesulitan.',
  'Aku suka meyakinkan orang tentang sebuah gagasan.',
  'Aku suka mengikuti langkah yang jelas dan teliti.',
  'Aku suka melihat cara kerja mesin atau alat.',
  'Aku senang membandingkan data dan mencari kesimpulan.',
  'Aku suka mengekspresikan perasaan lewat karya.',
  'Aku senang bekerja kelompok dan membantu anggota yang tertinggal.',
  'Aku suka mengatur kegiatan dan membagi tugas.',
  'Aku suka memastikan semuanya rapi dan sesuai aturan.',
] as const;

export const scale = ['Tidak sama sekali', 'Sedikit', 'Cukup', 'Sangat'] as const;

export const fields = [
  { key: 'sains-teknologi', name: 'Sains dan Teknologi', areas: ['investigatif', 'praktis'], learn: 'Matematika, fisika, pemrograman, dan rekayasa.', careers: ['Insinyur', 'Programmer', 'Peneliti', 'Analis data'], skills: ['Berpikir logis', 'Ketekunan', 'Belajar mandiri'] },
  { key: 'kesehatan', name: 'Kesehatan', areas: ['sosial', 'investigatif'], learn: 'Biologi, kimia, dan keterampilan merawat orang.', careers: ['Dokter', 'Perawat', 'Apoteker', 'Ahli gizi'], skills: ['Empati', 'Ketelitian', 'Tahan tekanan'] },
  { key: 'bisnis', name: 'Bisnis dan Manajemen', areas: ['enterprising', 'konvensional'], learn: 'Ekonomi, akuntansi, pemasaran, dan kepemimpinan.', careers: ['Wirausaha', 'Manajer', 'Akuntan', 'Analis keuangan'], skills: ['Komunikasi', 'Mengatur waktu', 'Mengambil keputusan'] },
  { key: 'kreatif', name: 'Kreatif dan Media', areas: ['artistik', 'enterprising'], learn: 'Desain, bahasa, seni, dan produksi media.', careers: ['Desainer', 'Penulis', 'Produser konten', 'Arsitek'], skills: ['Imajinasi', 'Estetika', 'Bercerita'] },
  { key: 'pendidikan', name: 'Pendidikan', areas: ['sosial', 'artistik'], learn: 'Pedagogi, psikologi belajar, dan bidang studi pilihan.', careers: ['Guru', 'Pelatih', 'Konselor', 'Pengembang kurikulum'], skills: ['Sabar', 'Menjelaskan', 'Mendengarkan'] },
  { key: 'sosial-humaniora', name: 'Sosial dan Humaniora', areas: ['sosial', 'investigatif'], learn: 'Hukum, psikologi, sosiologi, sejarah, dan hubungan internasional.', careers: ['Pengacara', 'Psikolog', 'Peneliti sosial', 'Diplomat'], skills: ['Berpikir kritis', 'Menulis', 'Berargumentasi'] },
] as const;

export const goalCategories = {
  kuliah: 'Kuliah dan jurusan',
  karier: 'Karier',
  beasiswa: 'Beasiswa',
  kemampuan: 'Kemampuan',
  kesejahteraan: 'Kesejahteraan diri',
} as const;
export type GoalCategory = keyof typeof goalCategories;

export const moods = ['Sulit', 'Kurang baik', 'Biasa', 'Baik', 'Sangat baik'] as const;

// Generic checklist only: no university, scholarship, date, or requirement is stated here.
export const campusChecklist = [
  'Tulis dua atau tiga jurusan yang menarik dan alasannya.',
  'Cari informasi di situs resmi kampus atau penyelenggara.',
  'Catat jalur masuk, persyaratan, dan tenggat dari sumber resmi.',
  'Tanyakan guru BK, kakak kelas, atau orang tuamu.',
  'Siapkan dokumen dan jadwal belajar sebelum tenggat.',
  'Waspadai tawaran yang meminta uang atau data pribadi yang tidak wajar.',
] as const;
