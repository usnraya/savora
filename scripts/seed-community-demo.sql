-- Contoh FIKTIF untuk Study Circle di proyek demo: pertanyaan dan jawaban yang sudah "dimoderasi".
-- Penulis = pemain contoh Rank (76000000-…, tidak bisa login, tanpa data pribadi; lihat seed-rank-demo.sql).
-- Aman dijalankan ulang (id tetap, on conflict do nothing).
-- Jalankan: npx supabase db query --remote=<ref> -f scripts/seed-community-demo.sql --yes
begin;

insert into private.study_posts (id, author_id, topic, body, alias, status, created_at, published_at, updated_at) values
  ('7a000000-0000-4000-8000-000000000001', '76000000-0000-4000-8000-000000000031', 'matematika',
   'Kenapa di persamaan 3x - 4 = 11 kita tambah 4 dulu, bukan bagi 3 dulu? Aku sering kebalik.',
   'Awan Biru 2817', 'published', now() - interval '3 days', now() - interval '3 days', now() - interval '3 days'),
  ('7a000000-0000-4000-8000-000000000002', '76000000-0000-4000-8000-000000000033', 'bahasa_inggris',
   'Bedanya "does" sama "do" itu kapan ya? Aku bingung kalau subjeknya nama orang.',
   'Senja Tenang 4402', 'published', now() - interval '2 days', now() - interval '2 days', now() - interval '2 days'),
  ('7a000000-0000-4000-8000-000000000003', '76000000-0000-4000-8000-000000000035', 'ipa',
   'Contoh perubahan energi kimia jadi energi gerak di sekitar rumah apa aja?',
   'Fajar Cerah 5130', 'published', now() - interval '1 day', now() - interval '1 day', now() - interval '1 day'),
  ('7a000000-0000-4000-8000-000000000004', '76000000-0000-4000-8000-000000000037', 'bahasa_indonesia',
   'Cara cepat menemukan kalimat utama di paragraf gimana? Kadang ada di tengah.',
   'Embun Hijau 7764', 'published', now() - interval '20 hours', now() - interval '20 hours', now() - interval '20 hours'),
  ('7a000000-0000-4000-8000-000000000005', '76000000-0000-4000-8000-000000000032', 'ips',
   'Apa bedanya kebutuhan primer dan sekunder? Gurunya bilang internet bisa jadi primer, kok bisa?',
   'Rimba Berani 3391', 'published', now() - interval '6 hours', now() - interval '6 hours', now() - interval '6 hours')
on conflict (id) do nothing;

insert into private.study_replies (id, post_id, author_id, body, status, created_at, published_at) values
  ('7b000000-0000-4000-8000-000000000001', '7a000000-0000-4000-8000-000000000001', '76000000-0000-4000-8000-000000000034',
   'Bayangin kebalikan dari urutan hitung. Di 3x - 4, x dikali 3 dulu baru dikurangi 4. Jadi membukanya dari belakang: tambah 4 dulu (3x = 15), baru bagi 3 (x = 5).',
   'approved', now() - interval '2 days', now() - interval '2 days'),
  ('7b000000-0000-4000-8000-000000000002', '7a000000-0000-4000-8000-000000000001', '76000000-0000-4000-8000-000000000036',
   'Sebenarnya bagi 3 dulu juga boleh, tapi jadinya x - 4/3 = 11/3, pecahannya repot. Tambah 4 dulu lebih gampang.',
   'approved', now() - interval '40 hours', now() - interval '40 hours'),
  ('7b000000-0000-4000-8000-000000000003', '7a000000-0000-4000-8000-000000000002', '76000000-0000-4000-8000-000000000031',
   'Nama satu orang sama dengan he atau she, jadi pakai does. Contoh: Does Rina like math? Kalau dua orang atau lebih, pakai do.',
   'approved', now() - interval '30 hours', now() - interval '30 hours'),
  ('7b000000-0000-4000-8000-000000000004', '7a000000-0000-4000-8000-000000000003', '76000000-0000-4000-8000-000000000038',
   'Kita sendiri! Makanan (energi kimia) diubah tubuh jadi energi gerak waktu jalan atau main bola. Motor bensin juga: bensin terbakar lalu rodanya berputar.',
   'approved', now() - interval '18 hours', now() - interval '18 hours'),
  ('7b000000-0000-4000-8000-000000000005', '7a000000-0000-4000-8000-000000000004', '76000000-0000-4000-8000-000000000033',
   'Cari kalimat yang paling umum, lalu cek apakah kalimat lain menjelaskan kalimat itu. Kalau iya, itu kalimat utamanya, walaupun letaknya di tengah.',
   'approved', now() - interval '10 hours', now() - interval '10 hours')
on conflict (id) do nothing;

commit;

-- Hapus contoh ini:
-- delete from private.study_replies where id::text like '7b000000-%';
-- delete from private.study_posts where id::text like '7a000000-%';
