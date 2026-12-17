-- Pemain contoh FIKTIF untuk Rank di proyek demo (tidak bisa login, tanpa data pribadi).
-- Tersebar di beberapa kota agar papan Kota/Provinsi/Nasional terisi. Aman dijalankan ulang.
-- Hapus: delete dari tabel terkait untuk user_id like '76000000-%' (lihat bagian bawah, dikomentari).
-- Jalankan: npx supabase db query --remote=<ref> -f scripts/seed-rank-demo.sql --yes
begin;

-- One fictional school per city.
insert into private.institutions (id, region_code)
select ('76000000-0000-4000-8001-00000000' || c)::uuid, c from unnest(array['3171', '3201', '3273', '3578', '5171', '7371']) c
on conflict (id) do nothing;

-- n, grade, city, number of quizzes completed (SD: 10 XP each; SMP: 10 XP each).
create temporary table zz_players (n int, grade int, city text, quizzes int) on commit drop;
insert into zz_players values
  -- SD kelas 5
  (1, 5, '3273', 7), (2, 5, '3273', 6), (3, 5, '3273', 4), (4, 5, '3273', 2),
  (5, 5, '3201', 7), (6, 5, '3201', 3),
  (7, 5, '3578', 7), (8, 5, '3578', 6), (9, 5, '3578', 5), (10, 5, '3578', 1),
  (11, 5, '3171', 6), (12, 5, '3171', 4), (13, 5, '3171', 3),
  (14, 5, '5171', 7), (15, 5, '5171', 2),
  (16, 5, '7371', 6), (17, 5, '7371', 5), (18, 5, '7371', 3),
  -- SMP kelas 8
  (31, 8, '3273', 6), (32, 8, '3273', 3), (33, 8, '3578', 5), (34, 8, '3578', 4),
  (35, 8, '3171', 6), (36, 8, '5171', 2), (37, 8, '7371', 5), (38, 8, '3201', 1);

create temporary table zz_ids on commit drop as
select p.*, ('76000000-0000-4000-8000-' || lpad(p.n::text, 12, '0'))::uuid as id from zz_players p;

insert into auth.users (instance_id, id, aud, role, email, created_at, updated_at)
select '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', 'contoh.rank.' || n || '@asg-demo.example', now(), now()
from zz_ids on conflict (id) do nothing;
insert into private.demo_accounts (user_id, is_demo, label) select id, true, 'Pemain contoh Rank' from zz_ids on conflict do nothing;
insert into private.memberships (user_id, role) select id, 'student' from zz_ids on conflict do nothing;
insert into private.student_profiles (user_id, birth_date, grade)
select id, (current_date - make_interval(years => grade + 5, days => 30))::date, grade from zz_ids on conflict do nothing;
insert into private.institution_affiliations (user_id, institution_id)
select id, ('76000000-0000-4000-8001-00000000' || city)::uuid from zz_ids on conflict do nothing;

-- SD XP
insert into private.learning_completions (user_id, quiz_id)
select z.id, q.id from zz_ids z
join lateral (select id from private.learning_quizzes order by id limit z.quizzes) q on true
where z.grade <= 6 on conflict do nothing;
insert into private.learning_xp_events (user_id, quiz_id, xp)
select c.user_id, c.quiz_id, q.xp from private.learning_completions c join private.learning_quizzes q on q.id = c.quiz_id
where c.user_id::text like '76000000-%' on conflict do nothing;

-- SMP XP
insert into private.smp_completions (user_id, quiz_id)
select z.id, q.id from zz_ids z
join lateral (select id from private.smp_quizzes order by id limit z.quizzes) q on true
where z.grade between 7 and 9 on conflict do nothing;
insert into private.smp_xp_events (user_id, quiz_id, xp)
select c.user_id, c.quiz_id, q.xp from private.smp_completions c join private.smp_quizzes q on q.id = c.quiz_id
where c.user_id::text like '76000000-%' on conflict do nothing;

commit;

-- Untuk menghapus pemain contoh (jalankan terpisah bila perlu):
-- delete from private.learning_xp_events where user_id::text like '76000000-%';
-- delete from private.learning_completions where user_id::text like '76000000-%';
-- delete from private.smp_xp_events where user_id::text like '76000000-%';
-- delete from private.smp_completions where user_id::text like '76000000-%';
-- delete from private.institution_affiliations where user_id::text like '76000000-%';
-- delete from private.student_profiles where user_id::text like '76000000-%';
-- delete from private.memberships where user_id::text like '76000000-%';
-- delete from private.demo_accounts where user_id::text like '76000000-%';
-- delete from auth.users where id::text like '76000000-%';
