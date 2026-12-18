// Display text only. The database is the source of truth for eligibility and XP.
// Lessons open inside the SD app; the older public pages under /sd/belajar stay for guests.
export const quizzes = {
  'keamanan-digital': { title: 'Menjaga informasi pribadi', href: '/sd/app/belajar/keamanan-digital' },
  'pertemanan': { title: 'Berteman dengan baik', href: '/sd/app/belajar/pertemanan' },
  'matematika': { title: 'Pecahan dan persen', href: '/sd/app/belajar/matematika' },
  'bahasa-indonesia': { title: 'Ide pokok paragraf', href: '/sd/app/belajar/bahasa-indonesia' },
  'ipa': { title: 'Makhluk hidup dan lingkungan', href: '/sd/app/belajar/ipa' },
  'ips': { title: 'Mengenal negara ASEAN', href: '/sd/app/belajar/ips' },
  'ppkn': { title: 'Hak, kewajiban, dan Pancasila', href: '/sd/app/belajar/ppkn' },
  // Kelas 1–2 and 3–4 (migration 26). Prototype drafts for teacher review.
  'berhitung': { title: 'Penjumlahan dan pengurangan', href: '/sd/app/belajar/berhitung' },
  'membaca': { title: 'Huruf dan suku kata', href: '/sd/app/belajar/membaca' },
  'tubuhku': { title: 'Tubuhku milikku', href: '/sd/app/belajar/tubuhku' },
  'berbagi': { title: 'Berbagi dan bergiliran', href: '/sd/app/belajar/berbagi' },
  'perkalian': { title: 'Perkalian dasar', href: '/sd/app/belajar/perkalian' },
  'cerita': { title: 'Membaca cerita pendek', href: '/sd/app/belajar/cerita' },
  'wujud-benda': { title: 'Wujud benda', href: '/sd/app/belajar/wujud-benda' },
  // One grade each (migration 36). Prototype drafts for teacher review.
  'panca-indra': { title: 'Panca indraku', href: '/sd/app/belajar/panca-indra' },
  'perasaanku': { title: 'Mengenali perasaanku', href: '/sd/app/belajar/perasaanku' },
  'nilai-tempat': { title: 'Puluhan dan satuan', href: '/sd/app/belajar/nilai-tempat' },
  'kalimat': { title: 'Kalimat dan tanda baca', href: '/sd/app/belajar/kalimat' },
  'aturan': { title: 'Aturan di rumah dan sekolah', href: '/sd/app/belajar/aturan' },
  'rahasia': { title: 'Rahasia baik dan rahasia buruk', href: '/sd/app/belajar/rahasia' },
  'minta-tolong': { title: 'Orang dewasa tepercaya', href: '/sd/app/belajar/minta-tolong' },
  'aman-online': { title: 'Aman main gim online', href: '/sd/app/belajar/aman-online' },
  'pembagian': { title: 'Pembagian dasar', href: '/sd/app/belajar/pembagian' },
  'sinonim': { title: 'Sinonim dan antonim', href: '/sd/app/belajar/sinonim' },
  'gaya': { title: 'Gaya dan gerak', href: '/sd/app/belajar/gaya' },
  'keragaman': { title: 'Keragaman budaya Indonesia', href: '/sd/app/belajar/keragaman' },
  'jejak-digital': { title: 'Jejak digital dan berbagi foto', href: '/sd/app/belajar/jejak-digital' },
  'berani-bersuara': { title: 'Jadi teman yang berani bersuara', href: '/sd/app/belajar/berani-bersuara' },
  'bangun-ruang': { title: 'Volume kubus dan balok', href: '/sd/app/belajar/bangun-ruang' },
  'fakta-opini': { title: 'Fakta, opini, dan hoaks', href: '/sd/app/belajar/fakta-opini' },
  'tata-surya': { title: 'Mengenal tata surya', href: '/sd/app/belajar/tata-surya' },
  'kenalan-online': { title: 'Hati-hati kenalan di internet', href: '/sd/app/belajar/kenalan-online' },
} as const;

export type QuizId = keyof typeof quizzes;

export const challenges = {
  'mulai-hebat': { title: 'Mulai hebat', text: 'Selesaikan dua latihan apa saja.', xp: 10 },
  // Kelas 1
  'aman-awal': { title: 'Anak berani', text: 'Selesaikan Tubuhku milikku dan Mengenali perasaanku.', xp: 15 },
  'jelajah-awal': { title: 'Penjelajah cilik', text: 'Selesaikan kelima latihan kelas 1.', xp: 25 },
  // Kelas 2
  'aman-k2': { title: 'Berani bercerita', text: 'Selesaikan Berbagi dan bergiliran serta Rahasia baik dan rahasia buruk.', xp: 15 },
  'jelajah-k2': { title: 'Penjelajah kelas 2', text: 'Selesaikan kelima latihan kelas 2.', xp: 25 },
  // Kelas 3
  'aman-k3': { title: 'Lingkaran aman', text: 'Selesaikan Orang dewasa tepercaya dan Aman main gim online.', xp: 15 },
  'jelajah-tengah': { title: 'Penjelajah hebat', text: 'Selesaikan kelima latihan kelas 3.', xp: 25 },
  // Kelas 4
  'teman-aman': { title: 'Teman yang aman', text: 'Selesaikan Berteman dengan baik dan Menjaga informasi pribadi.', xp: 15 },
  'jelajah-k4': { title: 'Penjelajah kelas 4', text: 'Selesaikan keenam latihan kelas 4.', xp: 25 },
  // Kelas 5
  'aman-k5': { title: 'Suara yang menjaga', text: 'Selesaikan Jejak digital dan Jadi teman yang berani bersuara.', xp: 15 },
  'semua-latihan': { title: 'Penjelajah belajar', text: 'Selesaikan kelima latihan kelas 5.', xp: 25 },
  // Kelas 6
  'aman-k6': { title: 'Cerdas di internet', text: 'Selesaikan Hati-hati kenalan di internet dan Fakta, opini, dan hoaks.', xp: 15 },
  'jelajah-k6': { title: 'Siap ke SMP', text: 'Selesaikan keenam latihan kelas 6.', xp: 25 },
} as const;

export type ChallengeId = keyof typeof challenges;

export type Progress = {
  total_xp: number;
  level: number;
  level_min_xp: number;
  next_level_xp: number | null;
  completed_quizzes: string[];
  claimed_challenges: string[];
  claimable_challenges: string[];
};

// Level ladder shown to children. Thresholds must match private.learning_levels (checked in tests).
export const levels = [
  { level: 1, minXp: 0, title: 'Penjelajah Baru' },
  { level: 2, minXp: 15, title: 'Pembelajar Rajin' },
  { level: 3, minXp: 30, title: 'Penjaga Teman' },
  { level: 4, minXp: 50, title: 'Bintang Kelas' },
  { level: 5, minXp: 70, title: 'Sahabat Asha' },
  { level: 6, minXp: 90, title: 'Pelindung Cilik' },
] as const;

export function levelTitle(level: number): string {
  return levels.find((item) => item.level === level)?.title ?? 'Penjelajah Baru';
}

// Badges are a display of what the server already recorded; they add no XP and are not stored.
export const badges = [
  { id: 'keamanan-digital', kind: 'quiz', title: 'Penjaga Data', text: 'Selesaikan latihan keamanan digital.' },
  { id: 'pertemanan', kind: 'quiz', title: 'Penolong Teman', text: 'Selesaikan latihan pertemanan.' },
  { id: 'matematika', kind: 'quiz', title: 'Jagoan Hitung', text: 'Selesaikan latihan matematika.' },
  { id: 'bahasa-indonesia', kind: 'quiz', title: 'Penulis Cilik', text: 'Selesaikan latihan Bahasa Indonesia.' },
  { id: 'ipa', kind: 'quiz', title: 'Sahabat Alam', text: 'Selesaikan latihan IPA.' },
  { id: 'ips', kind: 'quiz', title: 'Penjelajah ASEAN', text: 'Selesaikan latihan IPS.' },
  { id: 'ppkn', kind: 'quiz', title: 'Warga Teladan', text: 'Selesaikan latihan PPKn.' },
  { id: 'berhitung', kind: 'quiz', title: 'Jago Hitung Cilik', text: 'Selesaikan latihan berhitung.' },
  { id: 'membaca', kind: 'quiz', title: 'Pembaca Cilik', text: 'Selesaikan latihan membaca.' },
  { id: 'tubuhku', kind: 'quiz', title: 'Penjaga Diri', text: 'Selesaikan latihan Tubuhku milikku.' },
  { id: 'berbagi', kind: 'quiz', title: 'Teman Baik', text: 'Selesaikan latihan berbagi.' },
  { id: 'perkalian', kind: 'quiz', title: 'Jagoan Kali', text: 'Selesaikan latihan perkalian.' },
  { id: 'cerita', kind: 'quiz', title: 'Pembaca Cerita', text: 'Selesaikan latihan membaca cerita.' },
  { id: 'wujud-benda', kind: 'quiz', title: 'Ilmuwan Cilik', text: 'Selesaikan latihan wujud benda.' },
  { id: 'panca-indra', kind: 'quiz', title: 'Penjelajah Indra', text: 'Selesaikan latihan panca indra.' },
  { id: 'perasaanku', kind: 'quiz', title: 'Kenal Perasaan', text: 'Selesaikan latihan Mengenali perasaanku.' },
  { id: 'nilai-tempat', kind: 'quiz', title: 'Ahli Puluhan', text: 'Selesaikan latihan puluhan dan satuan.' },
  { id: 'kalimat', kind: 'quiz', title: 'Penyusun Kalimat', text: 'Selesaikan latihan kalimat dan tanda baca.' },
  { id: 'aturan', kind: 'quiz', title: 'Anak Tertib', text: 'Selesaikan latihan aturan di rumah dan sekolah.' },
  { id: 'rahasia', kind: 'quiz', title: 'Berani Cerita', text: 'Selesaikan latihan rahasia baik dan rahasia buruk.' },
  { id: 'minta-tolong', kind: 'quiz', title: 'Tahu Minta Tolong', text: 'Selesaikan latihan orang dewasa tepercaya.' },
  { id: 'aman-online', kind: 'quiz', title: 'Pemain Aman', text: 'Selesaikan latihan aman main gim online.' },
  { id: 'pembagian', kind: 'quiz', title: 'Jagoan Bagi', text: 'Selesaikan latihan pembagian.' },
  { id: 'sinonim', kind: 'quiz', title: 'Kaya Kata', text: 'Selesaikan latihan sinonim dan antonim.' },
  { id: 'gaya', kind: 'quiz', title: 'Peneliti Gerak', text: 'Selesaikan latihan gaya dan gerak.' },
  { id: 'keragaman', kind: 'quiz', title: 'Bangga Beragam', text: 'Selesaikan latihan keragaman budaya.' },
  { id: 'jejak-digital', kind: 'quiz', title: 'Bijak Mengunggah', text: 'Selesaikan latihan jejak digital.' },
  { id: 'berani-bersuara', kind: 'quiz', title: 'Teman Pemberani', text: 'Selesaikan latihan berani bersuara.' },
  { id: 'bangun-ruang', kind: 'quiz', title: 'Arsitek Cilik', text: 'Selesaikan latihan volume kubus dan balok.' },
  { id: 'fakta-opini', kind: 'quiz', title: 'Pemburu Fakta', text: 'Selesaikan latihan fakta, opini, dan hoaks.' },
  { id: 'tata-surya', kind: 'quiz', title: 'Penjelajah Angkasa', text: 'Selesaikan latihan tata surya.' },
  { id: 'kenalan-online', kind: 'quiz', title: 'Waspada Daring', text: 'Selesaikan latihan kenalan di internet.' },
  { id: 'mulai-hebat', kind: 'challenge', title: 'Langkah Pertama', text: 'Ambil hadiah tantangan Mulai hebat.' },
  { id: 'teman-aman', kind: 'challenge', title: 'Teman Aman', text: 'Ambil hadiah tantangan Teman yang aman.' },
  { id: 'semua-latihan', kind: 'challenge', title: 'Penjelajah Belajar', text: 'Ambil hadiah tantangan Penjelajah belajar.' },
  { id: 'aman-awal', kind: 'challenge', title: 'Berani Bilang Tidak', text: 'Ambil hadiah tantangan Anak berani.' },
  { id: 'jelajah-awal', kind: 'challenge', title: 'Penjelajah Cilik', text: 'Ambil hadiah tantangan Penjelajah cilik.' },
  { id: 'jelajah-tengah', kind: 'challenge', title: 'Penjelajah Hebat', text: 'Ambil hadiah tantangan Penjelajah hebat.' },
  { id: 'aman-k2', kind: 'challenge', title: 'Suara Berani', text: 'Ambil hadiah tantangan Berani bercerita.' },
  { id: 'jelajah-k2', kind: 'challenge', title: 'Penjelajah Kelas 2', text: 'Ambil hadiah tantangan Penjelajah kelas 2.' },
  { id: 'aman-k3', kind: 'challenge', title: 'Lingkaran Aman', text: 'Ambil hadiah tantangan Lingkaran aman.' },
  { id: 'jelajah-k4', kind: 'challenge', title: 'Penjelajah Kelas 4', text: 'Ambil hadiah tantangan Penjelajah kelas 4.' },
  { id: 'aman-k5', kind: 'challenge', title: 'Penjaga Teman', text: 'Ambil hadiah tantangan Suara yang menjaga.' },
  { id: 'aman-k6', kind: 'challenge', title: 'Cerdas Digital', text: 'Ambil hadiah tantangan Cerdas di internet.' },
  { id: 'jelajah-k6', kind: 'challenge', title: 'Siap ke SMP', text: 'Ambil hadiah tantangan Siap ke SMP.' },
] as const;

export function earnedBadges(progress: Progress | null): string[] {
  if (!progress) return [];
  return badges
    .filter((badge) => (badge.kind === 'quiz' ? progress.completed_quizzes : progress.claimed_challenges).includes(badge.id))
    .map((badge) => badge.id);
}

export const subjects = [
  { id: 'matematika', title: 'Matematika', text: 'Pecahan dan persen', quiz: 'matematika', tone: 'sun' },
  { id: 'bahasa-indonesia', title: 'Bahasa Indonesia', text: 'Ide pokok paragraf', quiz: 'bahasa-indonesia', tone: 'lilac' },
  { id: 'ipa', title: 'IPA', text: 'Makhluk hidup dan lingkungan', quiz: 'ipa', tone: 'mint' },
  { id: 'ips', title: 'IPS', text: 'Mengenal negara ASEAN', quiz: 'ips', tone: 'peach' },
  { id: 'ppkn', title: 'PPKn', text: 'Hak, kewajiban, dan Pancasila', quiz: 'ppkn', tone: 'rose' },
] as const;
