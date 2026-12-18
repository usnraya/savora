-- Sekolah, siswa, dan laporan FIKTIF untuk halaman Sosialisasi pemerintah (proyek demo saja).
-- Siswa contoh tidak bisa login dan tidak punya data pribadi; isi laporan hanya teks contoh.
-- Kasus sebagian besar berstatus selesai agar tidak memenuhi antrean triase, rujukan, atau Guru BK.
-- Aman dijalankan ulang. Hapus: lihat bagian bawah (dikomentari).
-- Jalankan: npx supabase db query --remote=<ref> -f scripts/seed-outreach-demo.sql --yes
begin;

-- n, level, name, city, number of reports. Counts differ so the ranking order is clear.
create temporary table zz_schools (n int, level text, name text, city text, reports int) on commit drop;
insert into zz_schools values
  (1, 'sd', 'SD Fiktif Cendana', '3578', 9),
  (2, 'sd', 'SD Fiktif Kenari', '3171', 6),
  (3, 'sd', 'SD Fiktif Melati', '7371', 3),
  (4, 'sd', 'SD Fiktif Teratai', '5171', 1),
  (5, 'smp', 'SMP Fiktif Angkasa', '3171', 11),
  (6, 'smp', 'SMP Fiktif Bahari', '3578', 7),
  (7, 'smp', 'SMP Fiktif Cakrawala', '3201', 4),
  (8, 'smp', 'SMP Fiktif Delima', '7371', 2),
  (9, 'sma', 'SMA Fiktif Nusantara', '3273', 8),
  (10, 'sma', 'SMA Fiktif Pelita', '5171', 5),
  (11, 'sma', 'SMA Fiktif Rajawali', '3201', 2),
  (12, 'sma', 'SMA Fiktif Seruni', '3171', 0);

create temporary table zz_s on commit drop as
select z.*,
  ('7e000000-0000-4000-8001-' || lpad(z.n::text, 12, '0'))::uuid as school_id,
  ('7e000000-0000-4000-8002-' || lpad(z.n::text, 12, '0'))::uuid as class_id,
  case z.level when 'sd' then '5A' when 'smp' then '8B' else '11C' end as class_name
from zz_schools z;

insert into private.schools (id, name, status, region_code, self_signup)
select school_id, name, 'verified', city, false from zz_s on conflict (id) do nothing;
insert into private.school_classes (id, school_id, level, name, academic_year)
select class_id, school_id, level, class_name, '2026/2027' from zz_s on conflict (id) do nothing;

-- One fictional student per report: k-th report of school n.
create temporary table zz_r on commit drop as
select s.n, s.level, s.school_id, s.class_id, k,
  s.n * 100 + k as m,
  ('7e000000-0000-4000-8000-' || lpad((s.n * 100 + k)::text, 12, '0'))::uuid as user_id,
  ('7e000000-0000-4000-8003-' || lpad((s.n * 100 + k)::text, 12, '0'))::uuid as report_id,
  ('7e000000-0000-4000-8004-' || lpad((s.n * 100 + k)::text, 12, '0'))::uuid as case_id,
  (array['bullying_verbal', 'cyberbullying', 'pengucilan_sosial', 'bullying_fisik', 'intimidasi',
         'merasa_tidak_aman', 'bullying_verbal', 'lainnya'])[1 + (s.n + k) % 8] as category,
  -- Spread over the last ~100 days; the first few of each school fall within 30 days.
  now() - make_interval(days => k * 9 + s.n % 4) as at,
  -- About one in four still being handled; some of those flagged as needing help soon.
  (k % 4 = 1) as still_open
from zz_s s cross join lateral generate_series(1, s.reports) k;

insert into auth.users (instance_id, id, aud, role, email, created_at, updated_at)
select '00000000-0000-0000-0000-000000000000', user_id, 'authenticated', 'authenticated',
  'contoh.sosialisasi.' || m || '@asg-demo.example', at, at
from zz_r on conflict (id) do nothing;
insert into private.demo_accounts (user_id, is_demo, label)
select user_id, true, 'Siswa contoh Sosialisasi' from zz_r on conflict do nothing;
insert into private.memberships (user_id, role) select user_id, 'student' from zz_r on conflict do nothing;
insert into private.accounts (id, username, status)
select user_id, 'contohsos' || m, 'active' from zz_r on conflict do nothing;
insert into private.school_students (school_id, local_code, account_id, nickname)
select school_id, 'SOS-' || m, user_id, 'Siswa contoh ' || m from zz_r on conflict do nothing;
insert into private.student_memberships (account_id, school_id, class_id, level, starts_on, status)
select r.user_id, r.school_id, r.class_id, r.level, date '2026-07-13', 'active' from zz_r r
where not exists (select 1 from private.student_memberships x where x.account_id = r.user_id);

insert into public.reports (id, reporter_id, route, body, created_at, category, needs_immediate_help, contact_preference)
select report_id, user_id, 'independent', 'Laporan fiktif untuk contoh halaman Sosialisasi.', at, category,
  still_open and k % 8 = 1, 'aplikasi_saja'
from zz_r on conflict (id) do nothing;
insert into public.cases (id, report_id, route, status, created_at, updated_at, case_reference, workflow_status, risk_level)
select case_id, report_id, 'independent', case when still_open then 'in_progress' else 'closed' end, at, at,
  'SAV-SOS-' || m, case when still_open then 'in_progress' else 'closed' end,
  case when still_open and k % 8 = 1 then 'high' when still_open then 'medium' else 'low' end
from zz_r on conflict (id) do nothing;

commit;

-- Untuk menghapus data contoh (jalankan terpisah bila perlu):
-- delete from public.cases where id::text like '7e000000-%';
-- delete from public.reports where id::text like '7e000000-%';
-- delete from private.student_memberships where account_id::text like '7e000000-%';
-- delete from private.school_students where account_id::text like '7e000000-%';
-- delete from private.accounts where id::text like '7e000000-%';
-- delete from private.memberships where user_id::text like '7e000000-%';
-- delete from private.demo_accounts where user_id::text like '7e000000-%';
-- delete from auth.users where id::text like '7e000000-%';
-- delete from private.school_classes where id::text like '7e000000-%';
-- delete from private.schools where id::text like '7e000000-%';
