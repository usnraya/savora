import { describe, expect, it } from 'vitest';
import { textProblem } from '../lib/protection/word-filter';

describe('community word filter', () => {
  it.each([
    'dasar anjing kamu', 'ANJIIING', '4nj1ng lu', 'a n j i n g', 'a.n.j.i.n.g', 'goblok banget', 'gblk',
    'bacot', 'dasar tolol', 'asu', 'kontol', 'bgst', 'fuck this', 'wtf', 'mampus lu', 'babi',
  ])('menolak kata kasar: %s', (text) => expect(textProblem(text)).toBe('kasar'));

  it.each([
    'Bagaimana cara mencari nilai x pada 2x + 3 = 11?', 'Asumsi soal ini apa ya?', 'Pantai di Bali indah',
    'Warna bulan jingga saat senja', 'Aku suka cokelat', 'Kenapa energi kinetik berubah?', 'Kalimat tesis itu yang mana?',
    'Tolong jelaskan simple present tense', 'Makasih banyak, sekarang aku paham!', 'Aku masih bingung soal nomor 3',
  ])('menerima teks biasa: %s', (text) => expect(textProblem(text)).toBeNull());

  it.each([
    'wa aku 081234567890', 'chat aku ya', 'follow @akun_ku', 'cek https://contoh.com', 'dm aku', '+62 812 3456 7890',
  ])('menolak kontak pribadi: %s', (text) => expect(textProblem(text)).toBe('kontak'));
});
