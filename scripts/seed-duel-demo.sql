-- Pemain contoh FIKTIF untuk Tanding (migrasi 42) di proyek demo. Tidak bisa login, tanpa data pribadi.
-- 1) Minimal 3 pemain contoh di setiap kelas 1-12 (kelas 5 dan 8 sudah ada dari seed-rank-demo.sql).
-- 2) Poin rank awal untuk semua pemain contoh (sekali saja; poin yang sudah berubah tidak ditimpa).
-- 3) Isi ulang sampai 30 duel terbuka per kelas yang sudah dijawab pemain contoh, agar siswa demo
--    langsung punya lawan. Aman dijalankan ulang.
-- Jalankan: npx supabase db query --remote=<ref> -f scripts/seed-duel-demo.sql --yes
begin;

insert into private.institutions (id, region_code)
select ('76000000-0000-4000-8001-00000000' || c)::uuid, c from unnest(array['3171', '3201', '3273', '3578', '5171', '7371']) c
on conflict (id) do nothing;

-- n = 100 + grade * 10 + k, k = 1..3, spread over three cities.
create temporary table zz_new on commit drop as
select 100 + g * 10 + k as n, g as grade, (array['3273', '3578', '3171'])[k] as city,
  ('76000000-0000-4000-8000-' || lpad((100 + g * 10 + k)::text, 12, '0'))::uuid as id
from generate_series(1, 12) g cross join generate_series(1, 3) k
where g not in (5, 8);

insert into auth.users (instance_id, id, aud, role, email, created_at, updated_at)
select '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', 'contoh.rank.' || n || '@asg-demo.example', now(), now()
from zz_new on conflict (id) do nothing;
insert into private.demo_accounts (user_id, is_demo, label) select id, true, 'Pemain contoh Rank' from zz_new on conflict do nothing;
insert into private.memberships (user_id, role) select id, 'student' from zz_new on conflict do nothing;
insert into private.student_profiles (user_id, birth_date, grade)
select id, (current_date - make_interval(years => grade + 5, days => 30))::date, grade from zz_new on conflict do nothing;
insert into private.institution_affiliations (user_id, institution_id)
select id, ('76000000-0000-4000-8001-00000000' || city)::uuid from zz_new on conflict do nothing;

-- All fictional players with their trusted level and grade.
create temporary table zz_players on commit drop as
select u.id, i.level, i.grade, row_number() over (order by u.id) as k
from auth.users u cross join lateral private.league_identity(u.id) i
where u.id::text like '76000000-0000-4000-8000-%';

-- Starting points spread over all tiers; wins/losses roughly match the points.
insert into private.duel_ratings (user_id, level, points, wins, losses, draws)
select p.id, p.level, (p.k * 173 % 1700)::int, 2 + (p.k * 173 % 1700) / 40, 1 + p.k % 6, p.k % 3
from zz_players p
on conflict do nothing;

-- Open duels answered by fictional players (about 60% right), topped up to 30 per level and grade.
do $$
declare
  g record;
  v_need integer;
  v_id uuid;
  v_q jsonb;
  v_keys smallint[];
  v_ans smallint[];
  v_opts integer;
  v_player uuid;
begin
  for g in select distinct level, grade from zz_players loop
    select 30 - count(*) into v_need from private.duels d where d.status = 'waiting' and d.level = g.level and d.grade = g.grade;
    v_opts := case g.level when 'sd' then 3 else 4 end;
    for i in 1 .. greatest(v_need, 0) loop
      select q.questions, q.keys into v_q, v_keys from private.duel_pick(g.level, g.grade::smallint) q;
      select array_agg(case when random() < 0.6 then k else ((k + 1) % v_opts)::smallint end order by o)
        into v_ans from unnest(v_keys) with ordinality u(k, o);
      select p.id into v_player from zz_players p where p.level = g.level and p.grade = g.grade order by random() limit 1;
      insert into private.duels (level, grade, questions, keys) values (g.level, g.grade, v_q, v_keys) returning id into v_id;
      insert into private.duel_players (duel_id, user_id, slot, answers, score, submitted_at)
      values (v_id, v_player, 1, v_ans,
        (select count(*) from generate_subscripts(v_keys, 1) s(i) where v_ans[s.i] = v_keys[s.i]), now());
    end loop;
  end loop;
end $$;

commit;

-- Ringkasan
select d.level, d.grade, count(*) filter (where d.status = 'waiting') as duel_terbuka
from private.duels d group by 1, 2 order by 1, 2;

-- Untuk menghapus data contoh Tanding (jalankan terpisah bila perlu):
-- delete from private.duels d where exists (select 1 from private.duel_players p where p.duel_id = d.id and p.user_id::text like '76000000-%');
-- delete from private.duel_ratings where user_id::text like '76000000-%';
