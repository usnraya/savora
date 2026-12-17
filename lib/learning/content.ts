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
} as const;

export type QuizId = keyof typeof quizzes;

export const challenges = {
  'mulai-hebat': { title: 'Mulai hebat', text: 'Selesaikan dua latihan apa saja.', xp: 10 },
  'teman-aman': { title: 'Teman yang aman', text: 'Selesaikan latihan keamanan digital dan pertemanan.', xp: 15 },
  'semua-latihan': { title: 'Penjelajah belajar', text: 'Selesaikan Matematika, Bahasa Indonesia, keamanan digital, dan pertemanan.', xp: 25 },
  'aman-awal': { title: 'Anak berani', text: 'Selesaikan latihan Tubuhku milikku dan Berbagi.', xp: 15 },
  'jelajah-awal': { title: 'Penjelajah cilik', text: 'Selesaikan keempat latihan kelasmu.', xp: 25 },
  'jelajah-tengah': { title: 'Penjelajah hebat', text: 'Selesaikan Perkalian, Cerita, Wujud benda, keamanan digital, dan pertemanan.', xp: 25 },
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
  { id: 'mulai-hebat', kind: 'challenge', title: 'Langkah Pertama', text: 'Ambil hadiah tantangan Mulai hebat.' },
  { id: 'teman-aman', kind: 'challenge', title: 'Teman Aman', text: 'Ambil hadiah tantangan Teman yang aman.' },
  { id: 'semua-latihan', kind: 'challenge', title: 'Penjelajah Belajar', text: 'Ambil hadiah tantangan Penjelajah belajar.' },
  { id: 'aman-awal', kind: 'challenge', title: 'Berani Bilang Tidak', text: 'Ambil hadiah tantangan Anak berani.' },
  { id: 'jelajah-awal', kind: 'challenge', title: 'Penjelajah Cilik', text: 'Ambil hadiah tantangan Penjelajah cilik.' },
  { id: 'jelajah-tengah', kind: 'challenge', title: 'Penjelajah Hebat', text: 'Ambil hadiah tantangan Penjelajah hebat.' },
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
