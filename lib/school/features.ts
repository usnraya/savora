// Fixed choices for "Layanan BK" (migration 33). No free text in either direction.
export const bkTopics = {
  belajar: 'Belajar', teman: 'Teman', keluarga: 'Keluarga', perasaan: 'Perasaanku', masa_depan: 'Masa depan', lainnya: 'Lainnya',
} as const;
export const bkTimes = { secepatnya: 'Secepatnya', minggu_ini: 'Minggu ini', minggu_depan: 'Minggu depan' } as const;
export const bkPlaces = { ruang_bk: 'Ruang BK', ruang_kelas: 'Ruang kelas', daring_sekolah: 'Daring lewat sekolah' } as const;
export const bkStatus = { menunggu: 'Menunggu jadwal', dijadwalkan: 'Dijadwalkan', selesai: 'Selesai', dibatalkan: 'Dibatalkan' } as const;

export type BkTopic = keyof typeof bkTopics;
export type BkStatus = keyof typeof bkStatus;

const jakarta = 'Asia/Jakarta';
export function dateLabel(iso: string) {
  return new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', timeZone: jakarta }).format(new Date(`${iso.slice(0, 10)}T12:00:00+07:00`));
}
export function dateTimeLabel(iso: string) {
  return `${new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: jakarta }).format(new Date(iso))} WIB`;
}

// Days from today (Jakarta) to a date like 2026-12-20: 0 today, 1 tomorrow, negative when late.
export function daysUntil(isoDate: string, now = new Date()) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: jakarta }).format(now);
  return Math.round((Date.parse(`${isoDate.slice(0, 10)}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
}
export function dueLabel(isoDate: string, now = new Date()) {
  const d = daysUntil(isoDate, now);
  if (d < 0) return 'Lewat batas waktu';
  if (d === 0) return 'Batas hari ini';
  if (d === 1) return 'Batas besok';
  return `Batas ${dateLabel(isoDate)}`;
}
