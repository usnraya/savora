// SD grade bands. The grade itself always comes from the database (my_learning_plan), never the client.
export type Band = 'awal' | 'tengah' | 'atas';

export function bandOf(grade: number | null | undefined): Band {
  if (grade === 1 || grade === 2) return 'awal';
  if (grade === 3 || grade === 4) return 'tengah';
  return 'atas';
}

export const bandInfo: Record<Band, { label: string; greeting: string; lead: string }> = {
  awal: { label: 'Kelas 1–2', greeting: 'Halo! Ayo belajar sambil bermain.', lead: 'Pilih gambar yang kamu suka.' },
  tengah: { label: 'Kelas 3–4', greeting: 'Siap belajar hal baru hari ini?', lead: 'Baca materinya, lalu coba kuisnya!' },
  atas: { label: 'Kelas 5–6', greeting: 'Siap belajar dan bertualang hari ini?', lead: 'Yuk, mulai petualangan serumu!' },
};
