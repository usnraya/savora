-- Cerita contoh FIKTIF untuk Safe Space di proyek demo, sudah "terbit" beserta tanggapan yang disetujui.
-- Penulis = pemain contoh Rank (76000000-…, tidak bisa login, tanpa data pribadi). Aman dijalankan ulang.
-- Jalankan: npx supabase db query --remote=<ref> -f scripts/seed-safe-space-demo.sql --yes
begin;

insert into public.stories (id, author_id, body, state, category, published_at, created_at, updated_at) values
  ('7c000000-0000-4000-8000-000000000001', '76000000-0000-4000-8000-000000000031',
   'Akhir-akhir ini aku sering ditinggal waktu istirahat. Teman satu meja sekarang main sama kelompok lain. Aku nggak tahu salahku apa. (cerita contoh fiktif)',
   'published', 'pertemanan', now() - interval '2 days', now() - interval '2 days', now() - interval '2 days'),
  ('7c000000-0000-4000-8000-000000000002', '76000000-0000-4000-8000-000000000034',
   'Minggu depan ada tiga ulangan sekaligus. Tiap malam aku belajar sampai larut tapi tetap merasa belum siap, sampai susah tidur. (cerita contoh fiktif)',
   'published', 'tekanan_akademik', now() - interval '30 hours', now() - interval '30 hours', now() - interval '30 hours'),
  ('7c000000-0000-4000-8000-000000000003', '76000000-0000-4000-8000-000000000036',
   'Ada akun tanpa nama yang terus mengomentari fotoku dengan kata-kata jelek. Aku sudah memblokir, tapi muncul akun baru lagi. (cerita contoh fiktif)',
   'published', 'cyberbullying', now() - interval '20 hours', now() - interval '20 hours', now() - interval '20 hours'),
  ('7c000000-0000-4000-8000-000000000004', '76000000-0000-4000-8000-000000000038',
   'Dulu aku takut bicara di depan kelas. Kemarin aku berhasil presentasi tanpa gemetar, gara-gara latihan di depan cermin seminggu. (cerita contoh fiktif)',
   'published', 'cerita_positif', now() - interval '8 hours', now() - interval '8 hours', now() - interval '8 hours')
on conflict (id) do nothing;

insert into private.story_aliases (story_id, alias) values
  ('7c000000-0000-4000-8000-000000000001', 'Awan Lembut 2290'),
  ('7c000000-0000-4000-8000-000000000002', 'Samudra Tenang 6157'),
  ('7c000000-0000-4000-8000-000000000003', 'Embun Perak 4731'),
  ('7c000000-0000-4000-8000-000000000004', 'Fajar Berani 1846')
on conflict (story_id) do nothing;

insert into private.story_responses (id, story_id, author_id, body, status, published_at, created_at) values
  ('7d000000-0000-4000-8000-000000000001', '7c000000-0000-4000-8000-000000000001', '76000000-0000-4000-8000-000000000033',
   'Aku pernah ngalamin juga. Waktu itu aku coba gabung ke kegiatan ekskul dan dapat teman baru. Semoga kamu juga ketemu teman yang cocok.',
   'approved', now() - interval '40 hours', now() - interval '40 hours'),
  ('7d000000-0000-4000-8000-000000000002', '7c000000-0000-4000-8000-000000000002', '76000000-0000-4000-8000-000000000035',
   'Coba bikin jadwal kecil per hari, satu mata pelajaran saja, dan tetap tidur cukup. Cerita juga ke wali kelas soal jadwal ulangannya.',
   'approved', now() - interval '26 hours', now() - interval '26 hours'),
  ('7d000000-0000-4000-8000-000000000003', '7c000000-0000-4000-8000-000000000003', '76000000-0000-4000-8000-000000000032',
   'Simpan tangkapan layarnya dan cerita ke orang tua atau guru BK. Kamu juga bisa pakai Lapor kejadian. Itu bukan salahmu.',
   'approved', now() - interval '16 hours', now() - interval '16 hours')
on conflict (id) do nothing;

commit;

-- Hapus contoh ini:
-- delete from private.story_responses where id::text like '7d000000-%';
-- delete from public.stories where id::text like '7c000000-%';  (alias ikut terhapus)
