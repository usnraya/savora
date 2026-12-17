// Community text check for SMP/SMA posts, answers, and replies. Runs in the browser (instant hint,
// the text is kept) and again in the server action. Human moderators still read everything before it
// is published; this only stops the obvious cases early and kindly.
//
// Not used for Safe Space stories or reports: a student telling what happened may need to quote the
// words that hurt them, or say they want to die. Those must reach a person, never be blocked.

export type TextProblem = 'kasar' | 'kontak';

// Insults, swearing, sexual words, and slurs that Indonesian teens commonly use, including short
// chat spellings. Matched after normalising (see normalise) so "4nj1ng", "anjiiing" and "a.n.j.i.n.g"
// are caught too.
const anywhere = [
  'anjing', 'anjg', 'anjir', 'anjrit', 'anjay', 'njing', 'bangsat', 'bangsad', 'bgst', 'bajingan', 'brengsek', 'bangke',
  'goblok', 'goblog', 'gblk', 'tolol', 'idiot', 'dongo', 'dungu', 'kampret', 'keparat', 'sialan', 'kunyuk', 'monyet',
  'jancok', 'jancuk', 'dancok', 'kontol', 'kntl', 'memek', 'ngentot', 'ngentod', 'entot', 'ngewe', 'pepek', 'peler',
  'lonte', 'pelacur', 'jablay', 'bokep', 'sange', 'colmek', 'titit', 'pantek', 'pukimak', 'kimak', 'cukimai', 'bacot',
  'bacod', 'ndasmu', 'mampus', 'modar', 'bencong', 'banci', 'fuck', 'shit', 'bitch', 'asshole',
  'bastard', 'nigga', 'retard', 'pussy', 'judol', 'gacor',
];
// Short words that are also parts of normal words (asumsi, pantai, cokelat), so only whole words count.
const wholeWord = ['asu', 'asw', 'babi', 'tai', 'taik', 'tahi', 'cok', 'cuk', 'jing', 'njir', 'bego', 'begok', 'tll',
  'setan', 'iblis', 'kafir', 'cina', 'negro', 'nazi', 'wtf', 'stfu', 'fck', 'fak', 'dick', 'sex', 'seks', 'coli',
  'mmk', 'ewe', 'bct', 'slot', 'autis', 'cacat'];

const leet: Record<string, string> = { '4': 'a', '@': 'a', '3': 'e', '1': 'i', '!': 'i', '0': 'o', '5': 's', '$': 's', '7': 't', '9': 'g' };

// Lowercase, undo number-for-letter spelling, and squeeze repeated letters ("anjiiing" -> "anjing").
function normalise(value: string): string {
  return value.toLowerCase().replace(/[4@31!05$79]/g, (c) => leet[c] ?? c).replace(/([a-z])\1+/g, '$1');
}

const squeeze = (word: string) => word.replace(/([a-z])\1+/g, '$1');
const anywhereWords = anywhere.map(squeeze);
const wholeWords = new Set(wholeWord.map(squeeze));

// Phone numbers, social handles, links, and "chat me" invitations: no private contact in the community.
const contactPatterns = [
  /(\+?62[\s.-]?|\b0)8[\d\s.-]{7,14}\d/,
  /https?:\/\/|www\.|\b[a-z0-9-]+\.(com|id|net|org|me|ly|gg)\b/i,
  /(^|\s)@[a-z0-9_.]{3,}/i,
  /\b(wa|whatsapp|line|telegram|tele|dm|ig|instagram|tiktok|discord)\s*(aku|ku|gue|gw|saya|me)\b/i,
  /\b(chat|japri|hubungi|follow)\s+(aku|ku|gue|gw|saya)\b/i,
];

export function textProblem(value: string): TextProblem | null {
  if (contactPatterns.some((pattern) => pattern.test(value))) return 'kontak';
  const plain = normalise(value);
  const words = plain.split(/[^a-z]+/).filter(Boolean);
  if (words.some((word) => wholeWords.has(word))) return 'kasar';
  // Spelled out letter by letter ("a n j i n g", "a.n.j.i.n.g"): join those single-letter runs only,
  // so normal neighbouring words ("bulan jingga") are never glued together.
  const spelled = (plain.match(/(?:^|[^a-z])((?:[a-z][^a-z]+){3,}[a-z])(?=$|[^a-z])/g) ?? []).map((run) => squeeze(run.replace(/[^a-z]/g, '')));
  const candidates = [...words, ...spelled];
  if (candidates.some((w) => wholeWords.has(w) || anywhereWords.some((word) => w.includes(word)))) return 'kasar';
  return null;
}

export const textProblemMessage: Record<TextProblem, string> = {
  kasar: 'Ada kata yang kasar atau bisa menyakiti orang lain. Ganti dengan kata yang lebih baik, ya.',
  kontak: 'Jangan tulis nomor HP, akun media sosial, tautan, atau ajakan chat pribadi. Hapus dulu, lalu kirim lagi.',
};
