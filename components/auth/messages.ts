// Friendly, non-revealing messages for activation and recovery screens.
const keep = ' Kodemu belum terpakai.';
export const activationMessages: Record<string, string> = {
  invalid_code: 'Kodenya belum bisa dipakai. Cek lagi, atau minta bantuan sekolah.',
  method_not_allowed: 'Cara masuk ini belum diizinkan sekolahmu untuk jenjangmu. Tanyakan ke wali kelas.' + keep,
  consent_pending: 'Persetujuan masih diproses sekolah, jadi akses kelas belum dibuka.' + keep,
  school_unavailable: 'Data sekolahmu belum siap. Minta bantuan wali kelas.' + keep,
  membership_unavailable: 'Data kelasmu belum siap. Minta bantuan wali kelas.' + keep,
  'terlalu-sering': 'Terlalu banyak percobaan. Tunggu 15 menit lalu coba lagi, atau minta bantuan sekolah.',
  'sandi-lemah': 'Kata sandi minimal 10 karakter dan tidak memuat nama penggunamu.',
  'sandi-beda': 'Kedua kata sandi belum sama. Ketik ulang, ya.',
  'pin-lemah': 'PIN harus 6 angka dan tidak boleh angka yang sama atau berurutan (misalnya 111111 atau 123456).',
  'pin-beda': 'Kedua PIN belum sama. Ketik ulang, ya.',
  pendamping: 'Langkah ini harus ditemani orang tua. Centang kotaknya dulu, ya.',
  gagal: 'Ada yang tersendat di sistem kami. Coba lagi sebentar, ya.',
};

export function activationMessage(code?: string) {
  return code ? activationMessages[code] ?? activationMessages.gagal : null;
}
