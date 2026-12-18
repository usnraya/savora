-- Run only as a privileged user (postgres) after ALL migrations through 20261214000005, on a local
-- database or the demo project. Shared queues are counted only for this test's own fixtures,
-- so existing demo rows do not affect the result. Fictional fixtures only; everything is rolled back.
-- Helpers (zz_*) live in public inside the transaction and disappear on ROLLBACK.
begin;

create function public.zz_u(n integer) returns uuid language sql immutable as
$$ select ('70000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;
create function public.zz_as(n integer) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', public.zz_u(n)::text, true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', public.zz_u(n), 'role', 'authenticated')::text, true);
end $$;
create function public.zz_assert(p_ok boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_ok is not true then raise exception 'ASSERT FAILED: %', p_msg; end if;
end $$;
-- Exact SQLSTATE + message (LIKE pattern) check. The catch-all is confined to this helper, which
-- re-raises with a diagnostic unless BOTH the state and the message match.
create function public.zz_expect(p_sql text, p_state text, p_msg text) returns void language plpgsql as $$
declare v_failed boolean := false; v_state text; v_text text;
begin
  begin
    execute p_sql;
  exception when others then
    v_failed := true; v_state := sqlstate; v_text := sqlerrm;
  end;
  if not v_failed then raise exception 'EXPECTED FAILURE, got success: %', p_sql; end if;
  if v_state <> p_state or v_text not like p_msg then
    raise exception 'WRONG ERROR for %: expected % / %, got % / %', p_sql, p_state, p_msg, v_state, v_text;
  end if;
end $$;
create function public.zz_keys(p_rec jsonb) returns text language sql stable as
$$ select string_agg(k, ',' order by k) from jsonb_object_keys(p_rec) k $$;
grant execute on function public.zz_u(integer), public.zz_as(integer), public.zz_assert(boolean, text),
  public.zz_expect(text, text, text), public.zz_keys(jsonb) to anon, authenticated;

-- ---------------------------------------------------------------- fixtures (trusted provisioning)
-- 1 student A (school X)   2 student age 12, no institution   3 student grade 6   4 student C (school X)
-- 5 school officer X       6 school officer Y   7 moderator   8 intake   9 gov supervisor   10 gov officer
-- 11 independent officer   12 independent officer affiliated with X (conflict)   13 student NOT demo-flagged
insert into auth.users (id) select public.zz_u(n) from generate_series(1, 13) n;
insert into private.memberships (user_id, role)
  select public.zz_u(n), r from (values (1,'student'),(2,'student'),(3,'student'),(4,'student'),
    (5,'school'),(6,'school'),(7,'moderator'),(8,'intake'),(11,'independent'),(12,'independent'),
    (13,'student')) v(n, r);
insert into private.student_profiles (user_id, birth_date, grade) values
  (public.zz_u(1), (current_date - interval '15 years')::date, 9),
  (public.zz_u(2), (current_date - interval '12 years')::date, 7),
  (public.zz_u(3), (current_date - interval '14 years')::date, 6),
  (public.zz_u(4), (current_date - interval '15 years')::date, 9),
  (public.zz_u(13), (current_date - interval '15 years')::date, 9);
insert into private.institutions (id) values
  ('71000000-0000-0000-0000-000000000001'), ('71000000-0000-0000-0000-000000000002');
insert into private.institution_affiliations (user_id, institution_id) values
  (public.zz_u(1), '71000000-0000-0000-0000-000000000001'),
  (public.zz_u(4), '71000000-0000-0000-0000-000000000001'),
  (public.zz_u(5), '71000000-0000-0000-0000-000000000001'),
  (public.zz_u(6), '71000000-0000-0000-0000-000000000002'),
  (public.zz_u(12), '71000000-0000-0000-0000-000000000001');
insert into private.government_memberships (user_id) values (public.zz_u(9)), (public.zz_u(10));
insert into private.government_roles (user_id, is_supervisor) values (public.zz_u(9), true), (public.zz_u(10), false);
insert into private.demo_accounts (user_id) select public.zz_u(n) from generate_series(1, 12) n;
update private.application_settings set value = 'true' where key = 'demo_mode';

-- ---------------------------------------------------------------- structural / privilege checks
select public.zz_assert(has_function_privilege('authenticated', 'public.submit_story(text,text)', 'execute')
  and not has_function_privilege('anon', 'public.submit_story(text,text)', 'execute'), 'story fn grants');
select public.zz_assert(not has_function_privilege('authenticated', 'private.assign_case(uuid,uuid)', 'execute')
  and not has_function_privilege('anon', 'private.assign_case(uuid,uuid)', 'execute'), 'assign_case closed to clients');
select public.zz_assert(not has_function_privilege('authenticated', 'public.submit_report(text,text)', 'execute')
  and not has_function_privilege('authenticated', 'public.moderate_story(uuid,text)', 'execute'), 'legacy stays revoked');
select public.zz_assert(not exists (
  select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'private' and c.relkind = 'r' and not c.relrowsecurity
    and c.relname in ('application_settings','demo_accounts','audit_log','story_aliases','story_moderation_notes',
      'story_supports','story_responses','case_transitions','case_student_updates','case_internal_notes',
      'case_status_history','case_attached_stories','government_roles','case_referrals')), 'RLS on new tables');
select public.zz_assert(not exists (select 1 from pg_policies where schemaname = 'private'
  or (schemaname = 'public' and tablename = 'stories')), 'no policies');

-- ---------------------------------------------------------------- anon denied
select set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claims', '', true);
set local role anon;
select public.zz_expect($q$select * from public.list_published_stories()$q$, '42501', 'permission denied for function list_published_stories');
select public.zz_expect($q$select * from public.my_reports()$q$, '42501', 'permission denied for function my_reports');
select public.zz_expect($q$select * from public.school_cases()$q$, '42501', 'permission denied for function school_cases');
select public.zz_expect($q$select * from public.gov_aggregate_stats()$q$, '42501', 'permission denied for function gov_aggregate_stats');
reset role;

-- ---------------------------------------------------------------- demo isolation
set local role authenticated;
select public.zz_as(13);  -- valid student, but NOT flagged is_demo
select public.zz_expect($q$select * from public.my_reports()$q$, '42501', 'Demo mode required');
select public.zz_expect($q$select public.submit_story('bullying', 'Cerita fiktif')$q$, '42501', 'Demo mode required');
reset role;
update private.application_settings set value = 'false' where key = 'demo_mode';
set local role authenticated;
select public.zz_as(1);
select public.zz_expect($q$select * from public.my_reports()$q$, '42501', 'Demo mode required');
reset role;
update private.application_settings set value = 'true' where key = 'demo_mode';

-- ---------------------------------------------------------------- Safe Space
set local role authenticated;
select public.zz_as(2);  -- age 12, grade 7
select public.zz_expect($q$select public.submit_story('bullying', 'Cerita fiktif')$q$, '42501', 'Not authorized');
select public.zz_as(3);  -- age 14, grade 6
select public.zz_expect($q$select public.submit_story('bullying', 'Cerita fiktif')$q$, '42501', 'Not authorized');
select public.zz_expect($q$select * from public.list_published_stories()$q$, '42501', 'Not authorized');
select public.zz_as(1);
select public.zz_expect($q$select public.submit_story('lain_lain', 'Cerita fiktif')$q$, '22023', 'Invalid category');
select public.zz_expect($q$select public.submit_story('bullying', '   ')$q$, '22023', 'Invalid body');
select set_config('t.story', public.submit_story('bullying', 'Cerita fiktif tentang ejekan di kelas.')::text, true);
select public.zz_assert((select count(*) from public.my_stories() where status = 'pending_review') = 1, 'own story pending');
select public.zz_assert(not exists (select 1 from public.list_published_stories() where id = current_setting('t.story')::uuid), 'unpublished not listed');
select public.zz_expect($q$select public.add_story_support(current_setting('t.story')::uuid, 'aku_mendukungmu')$q$, '22023', 'Story not available');

-- moderator: content only
select public.zz_as(7);
select public.zz_assert((select count(*) from public.moderation_queue() where story_id = current_setting('t.story')::uuid) = 1, 'moderator sees queue');
select public.zz_assert((select public.zz_keys(to_jsonb(q)) from public.moderation_queue() q limit 1)
  = 'body,category,created_at,item_id,kind,status,story_id', 'queue has no author fields');
select public.zz_expect($q$select * from public.my_reports()$q$, '42501', 'Not authorized');
select public.zz_expect($q$select * from public.school_cases()$q$, '42501', 'Not authorized');
select public.zz_expect($q$select * from public.intake_queue()$q$, '42501', 'Not authorized');
select public.zz_expect($q$select * from public.gov_referrals()$q$, '42501', 'Not authorized');
select public.zz_expect($q$select * from public.reports$q$, '42501', 'permission denied for table reports');
select public.zz_expect($q$select * from public.cases$q$, '42501', 'permission denied for table cases');
select public.zz_expect($q$select * from private.student_profiles$q$, '42501', 'permission denied for table student_profiles');
select public.zz_expect($q$select public.moderate_story(current_setting('t.story')::uuid, 'request_revision', null)$q$, '22023', 'Revision explanation required');
select public.zz_expect($q$select public.moderate_story(current_setting('t.story')::uuid, 'bogus', null)$q$, '22023', 'Invalid decision');
select public.moderate_story(current_setting('t.story')::uuid, 'request_revision', 'Mohon hapus nama lengkap teman.');
select public.add_story_internal_note(current_setting('t.story')::uuid, 'RAHASIA catatan internal moderator');

select public.zz_as(1);
select public.zz_assert((select count(*) from public.my_stories()
  where status = 'needs_revision' and revision_message = 'Mohon hapus nama lengkap teman.') = 1, 'student sees revision message');
select public.zz_assert((select public.zz_keys(to_jsonb(s)) from public.my_stories() s limit 1)
  = 'category,created_at,id,revision_message,status,updated_at', 'my_stories has no internal note');
select public.zz_expect($q$select public.moderate_story(current_setting('t.story')::uuid, 'publish', null)$q$, '42501', 'Not authorized');
select public.zz_expect($q$select * from public.moderation_queue()$q$, '42501', 'Not authorized');
select public.resubmit_story(current_setting('t.story')::uuid, 'Cerita fiktif tentang ejekan, tanpa nama.');
select public.zz_as(7);
select public.moderate_story(current_setting('t.story')::uuid, 'publish', null);

select public.zz_as(1);
select public.zz_assert((select count(*) from public.list_published_stories() where id = current_setting('t.story')::uuid) = 1, 'published story listed');
select public.zz_assert((select public.zz_keys(to_jsonb(s)) from public.list_published_stories() s limit 1)
  = 'alias,body,category,id,published_at', 'story list exposes only id, alias, category, body, published_at');
select public.zz_assert((select alias ~ '^[A-Za-z]+ [A-Za-z]+ [0-9]{4}$' from public.list_published_stories() where id = current_setting('t.story')::uuid), 'alias shape');
select public.add_story_support(current_setting('t.story')::uuid, 'kamu_tidak_sendiri');
select public.zz_expect($q$select public.add_story_support(current_setting('t.story')::uuid, 'komentar_bebas')$q$, '22023', 'Invalid support');
select set_config('t.resp', public.submit_response(current_setting('t.story')::uuid, 'Semangat, kamu tidak sendiri.')::text, true);
select public.zz_assert((select count(*) from public.list_published_responses(current_setting('t.story')::uuid)) = 0, 'unmoderated response hidden');
select public.zz_as(7);
select public.moderate_response(current_setting('t.resp')::uuid, 'approve');
select public.zz_as(4);
select public.zz_assert((select public.zz_keys(to_jsonb(r)) from public.list_published_responses(current_setting('t.story')::uuid) r limit 1)
  = 'body,id,published_at', 'response list minimal');
reset role;
select public.zz_assert((select count(*) from private.story_supports where story_id = current_setting('t.story')::uuid) = 1, 'support stored privately');

-- ---------------------------------------------------------------- reports
set local role authenticated;
select public.zz_as(1);
select public.zz_expect($q$select * from public.submit_report(p_category => 'bullying_verbal', p_description => 'Laporan fiktif', p_needs_immediate_help => false, p_contact_preference => 'sms_langsung')$q$, '22023', 'Invalid report options');
select public.zz_expect($q$select * from public.submit_report(p_category => 'bullying_verbal', p_description => 'Laporan fiktif', p_needs_immediate_help => false, p_contact_preference => 'aplikasi_saja', p_story_id => current_setting('t.story')::uuid)$q$, '22023', 'Story transfer requires explicit confirmation');
select set_config('t.rep1', r.report_id::text, true), set_config('t.ref1', r.case_reference, true)
  from public.submit_report(p_category => 'bullying_verbal', p_description => 'Laporan fiktif: diejek di kelas.',
    p_needs_immediate_help => false, p_contact_preference => 'aplikasi_saja') r;  -- no evidence needed
select public.zz_assert(current_setting('t.ref1') ~ '^ASG-DEMO-[0-9]{6}$', 'case reference format');
select set_config('t.rep2', r.report_id::text, true)
  from public.submit_report(p_category => 'cyberbullying', p_description => 'Laporan fiktif kedua.',
    p_needs_immediate_help => true, p_contact_preference => 'jangan_hubungi_dulu',
    p_story_id => current_setting('t.story')::uuid, p_confirm_story_transfer => true) r;
select public.zz_assert((select count(*) from public.my_case_timeline(current_setting('t.rep1')::uuid)) = 1, 'initial timeline entry');
select public.zz_as(4);
select public.zz_expect($q$select * from public.submit_report(p_category => 'intimidasi', p_description => 'Laporan fiktif', p_needs_immediate_help => false, p_contact_preference => 'aplikasi_saja', p_story_id => current_setting('t.story')::uuid, p_confirm_story_transfer => true)$q$, '42501', 'Not authorized');  -- not own story
select set_config('t.rep3', r.report_id::text, true)
  from public.submit_report(p_category => 'intimidasi', p_description => 'Laporan fiktif melibatkan staf.',
    p_needs_immediate_help => false, p_contact_preference => 'aplikasi_saja', p_involves_school_staff => true) r;
select public.zz_as(2);  -- no school affiliation
select set_config('t.rep4', r.report_id::text, true)
  from public.submit_report(p_category => 'merasa_tidak_aman', p_description => 'Laporan fiktif tanpa sekolah.',
    p_needs_immediate_help => false, p_contact_preference => 'aplikasi_saja') r;
select public.zz_assert((select count(*) from public.my_case_timeline(current_setting('t.rep1')::uuid)) = 0, 'other student sees no timeline');
reset role;

select set_config('t.case' || v.n, c.id::text, true)
  from (values (1, 't.rep1'), (2, 't.rep2'), (3, 't.rep3'), (4, 't.rep4')) v(n, k)
  join public.cases c on c.report_id = current_setting(v.k)::uuid;
select public.zz_assert((select count(*) from public.cases where route = 'school' and id in (current_setting('t.case1')::uuid, current_setting('t.case2')::uuid, current_setting('t.case3')::uuid, current_setting('t.case4')::uuid)) = 2
  and (select route from public.cases where id = current_setting('t.case3')::uuid) = 'independent'
  and (select route from public.cases where id = current_setting('t.case4')::uuid) = 'independent', 'server-side routing');
select public.zz_assert((select count(*) from private.case_attached_stories where case_id in (current_setting('t.case1')::uuid, current_setting('t.case2')::uuid, current_setting('t.case3')::uuid, current_setting('t.case4')::uuid)) = 1, 'story attached only on confirmed transfer');

-- ---------------------------------------------------------------- students cannot call officer functions
set local role authenticated;
select public.zz_as(1);
select public.zz_expect($q$select * from public.intake_queue()$q$, '42501', 'Not authorized');
select public.zz_expect(format($q$select public.intake_review(%L, 'school', 'alasan internal')$q$, current_setting('t.case1')), '42501', 'Not authorized');
select public.zz_expect(format($q$select public.set_case_risk(%L, 'low', 'alasan internal')$q$, current_setting('t.case1')), '42501', 'Not authorized');
select public.zz_expect(format($q$select public.add_case_internal_note(%L, 'catatan')$q$, current_setting('t.case1')), '42501', 'Not authorized');
select public.zz_expect($q$select * from public.school_cases()$q$, '42501', 'Not authorized');
select public.zz_expect($q$select * from public.independent_cases()$q$, '42501', 'Not authorized');
select public.zz_expect($q$select * from public.gov_referrals()$q$, '42501', 'Not authorized');
select public.zz_expect($q$select * from public.gov_aggregate_stats()$q$, '42501', 'Not authorized');
select public.zz_expect($q$select public.moderate_response(gen_random_uuid(), 'approve')$q$, '42501', 'Not authorized');

-- ---------------------------------------------------------------- intake
select public.zz_as(8);
select public.zz_assert((select count(*) from public.intake_queue() where case_id in (current_setting('t.case1')::uuid, current_setting('t.case2')::uuid, current_setting('t.case3')::uuid, current_setting('t.case4')::uuid)) = 4, 'intake queue');
select public.zz_expect(format($q$select public.intake_review(%L, 'school', 'RAHASIA penilaian awal')$q$, current_setting('t.case3')), '22023', 'School route not permitted');
select public.zz_expect(format($q$select public.intake_review(%L, 'sekolah', 'RAHASIA penilaian awal')$q$, current_setting('t.case1')), '22023', 'Invalid route');
select public.intake_review(current_setting('t.case3')::uuid, 'independent', 'RAHASIA penilaian awal');
select public.intake_review(current_setting('t.case1')::uuid, 'school', 'RAHASIA penilaian awal');
select public.intake_review(current_setting('t.case2')::uuid, 'school', 'RAHASIA penilaian awal');
select public.zz_expect(format($q$select public.set_case_risk(%L, 'pending_assessment', 'RAHASIA otomatis')$q$, current_setting('t.case1')), '22023', 'Invalid risk assessment');
select public.set_case_risk(current_setting('t.case1')::uuid, 'medium', 'RAHASIA penilaian risiko awal');
reset role;

-- ---------------------------------------------------------------- operator assignment (postgres only)
select public.zz_expect(format($q$select private.assign_case(%L, public.zz_u(11))$q$, current_setting('t.case4')), '22023', 'Intake review required');
select public.zz_expect(format($q$select private.assign_case(%L, public.zz_u(6))$q$, current_setting('t.case1')), '22023', 'Officer not eligible');  -- other school
select public.zz_expect(format($q$select private.assign_case(%L, public.zz_u(12))$q$, current_setting('t.case3')), '22023', 'Officer not eligible');  -- affiliated with case institution
select public.zz_expect(format($q$select private.assign_case(%L, public.zz_u(5))$q$, current_setting('t.case3')), '22023', 'Officer not eligible');  -- school role
select private.assign_case(current_setting('t.case1')::uuid, public.zz_u(5));
select private.assign_case(current_setting('t.case3')::uuid, public.zz_u(11));
set local role authenticated;
select public.zz_as(5);
select public.zz_expect(format($q$select private.assign_case(%L, public.zz_u(5))$q$, current_setting('t.case2')), '42501', 'permission denied for function assign_case');

-- ---------------------------------------------------------------- school: scope, update, referral
select public.zz_assert((select count(*) from public.school_cases()) = 1, 'school sees only its assigned case');
select public.zz_assert((select case_reference from public.school_cases() limit 1) = current_setting('t.ref1'), 'assigned case visible');
select public.zz_assert((select public.zz_keys(to_jsonb(s)) from public.school_cases() s limit 1) not like '%reporter%'
  and (select public.zz_keys(to_jsonb(s)) from public.school_cases() s limit 1) not like '%institution%', 'no reporter identity');
select public.zz_expect(format($q$select public.school_update_case(%L, 'under_assessment', 'RAHASIA x', 'x')$q$, current_setting('t.case3')), '42501', 'Not authorized');  -- independent route
select public.zz_expect(format($q$select public.school_update_case(%L, 'under_assessment', 'RAHASIA x', 'x')$q$, current_setting('t.case2')), '42501', 'Not authorized');  -- unassigned
select public.zz_expect(format($q$select public.school_update_case(%L, 'closed', 'RAHASIA tutup', 'x')$q$, current_setting('t.case1')), '22023', 'Invalid status transition');  -- received -> closed
select public.school_update_case(current_setting('t.case1')::uuid, 'under_assessment', 'RAHASIA mulai penilaian', 'Laporanmu sedang dinilai oleh petugas.');
select public.zz_expect(format($q$select public.school_update_case(%L, 'closed', '', 'x')$q$, current_setting('t.case1')), '22023', 'Closure reason required');
select public.zz_expect(format($q$select public.school_update_case(%L, 'follow_up', 'RAHASIA x', 'x')$q$, current_setting('t.case1')), '22023', 'Invalid status transition');
select public.add_case_internal_note(current_setting('t.case1')::uuid, 'RAHASIA catatan sekolah');
select public.set_case_risk(current_setting('t.case1')::uuid, 'high', 'RAHASIA penilaian ulang');
select public.zz_expect(format($q$select public.refer_case(%L, 'pendek')$q$, current_setting('t.case1')), '22023', 'Invalid referral reason');
select set_config('t.ref_id', public.refer_case(current_setting('t.case1')::uuid, 'RAHASIA perlu penanganan tingkat lanjut')::text, true);
select public.zz_expect(format($q$select public.refer_case(%L, 'RAHASIA rujukan kedua dicoba')$q$, current_setting('t.case1')), '23505', 'Referral already exists');
select public.zz_expect(format($q$select public.refer_case(%L, 'RAHASIA rujukan tanpa penugasan')$q$, current_setting('t.case2')), '42501', 'Not authorized');
select public.zz_expect($q$select * from public.gov_referrals()$q$, '42501', 'Not authorized');
-- cross-school denial
select public.zz_as(6);
select public.zz_assert((select count(*) from public.school_cases()) = 0, 'school Y sees nothing');
select public.zz_expect(format($q$select public.school_update_case(%L, 'in_progress', 'RAHASIA x', 'x')$q$, current_setting('t.case1')), '42501', 'Not authorized');
select public.zz_expect(format($q$select public.refer_case(%L, 'RAHASIA lintas sekolah dicoba')$q$, current_setting('t.case1')), '42501', 'Not authorized');
select public.zz_expect(format($q$select public.set_case_risk(%L, 'low', 'RAHASIA lintas sekolah')$q$, current_setting('t.case1')), '42501', 'Not authorized');
select public.zz_expect(format($q$select public.add_case_internal_note(%L, 'RAHASIA lintas sekolah')$q$, current_setting('t.case1')), '42501', 'Not authorized');

-- ---------------------------------------------------------------- government
select public.zz_as(10);  -- officer, not supervisor, not yet assigned
select public.zz_assert((select count(*) from public.gov_referrals()) = 0, 'unassigned officer sees nothing');
select public.zz_expect($q$select * from public.gov_unassigned_referrals()$q$, '42501', 'Not authorized');
select public.zz_expect(format($q$select public.government_assign_officer(%L, public.zz_u(10))$q$, current_setting('t.ref_id')), '42501', 'Not authorized');
select public.zz_expect(format($q$select public.gov_update_case(%L, 'in_progress', 'RAHASIA x', 'x')$q$, current_setting('t.ref_id')), '42501', 'Not authorized');
select public.zz_as(9);  -- supervisor
select public.zz_assert((select count(*) from public.gov_unassigned_referrals() where referral_id = current_setting('t.ref_id')::uuid) = 1, 'supervisor triage list');
select public.zz_assert((select public.zz_keys(to_jsonb(g)) from public.gov_unassigned_referrals() g limit 1)
  = 'case_reference,category,needs_immediate_help,referral_id,referred_at,risk_level,status', 'triage has no description');
select public.zz_assert((select count(*) from public.gov_referrals()) = 0, 'supervisor not auto-assigned');
select public.zz_expect(format($q$select public.government_assign_officer(%L, public.zz_u(11))$q$, current_setting('t.ref_id')), '22023', 'Officer not eligible');  -- not government
select public.zz_expect(format($q$select public.government_assign_officer(%L, public.zz_u(12))$q$, current_setting('t.ref_id')), '22023', 'Officer not eligible');
select public.government_assign_officer(current_setting('t.ref_id')::uuid, public.zz_u(10));
select public.zz_as(10);
select public.zz_assert((select count(*) from public.gov_referrals()) = 1, 'assigned officer sees the referral');
select public.zz_expect(format($q$select public.gov_update_case(%L, 'referred', 'RAHASIA x', 'x')$q$, current_setting('t.ref_id')), '22023', 'Invalid status transition');
select public.gov_update_case(current_setting('t.ref_id')::uuid, 'in_progress', 'RAHASIA pemerintah mulai', 'Penanganan lanjutan dimulai.');
select public.add_case_internal_note(current_setting('t.case1')::uuid, 'RAHASIA catatan pemerintah');
select public.gov_request_info(current_setting('t.ref_id')::uuid, 'Mohon konfirmasi apakah kamu masih memerlukan bantuan.');
select public.set_case_risk(current_setting('t.case1')::uuid, 'critical', 'RAHASIA eskalasi risiko');
select public.zz_assert((select count(*) from public.gov_aggregate_stats()) > 0
  and not exists (select 1 from public.gov_aggregate_stats() where total is not null and total < 5), 'small groups suppressed');
select public.zz_assert((select public.zz_keys(to_jsonb(a)) from public.gov_aggregate_stats() a limit 1) = 'bucket,dimension,total', 'aggregate has no case ids');
select public.zz_as(5);
select public.zz_expect($q$select * from public.gov_unassigned_referrals()$q$, '42501', 'Not authorized');

-- ---------------------------------------------------------------- student timeline: student-visible only
select public.zz_as(1);
select public.zz_assert((select count(*) from public.my_case_timeline(current_setting('t.rep1')::uuid)) = 6, 'six student-visible updates');
select public.zz_assert((select count(*) from public.my_case_timeline(current_setting('t.rep1')::uuid)
  where message like '%RAHASIA%') = 0, 'no internal text in timeline');
select public.zz_assert((select public.zz_keys(to_jsonb(t)) from public.my_case_timeline(current_setting('t.rep1')::uuid) t limit 1)
  = 'message,occurred_at,status', 'timeline has no actor');
select public.zz_assert((select public.zz_keys(to_jsonb(r)) from public.my_reports() r limit 1)
  = 'case_reference,category,created_at,report_id,status,updated_at', 'my_reports has no risk or assignee');
select public.zz_assert((select status from public.my_reports() where report_id = current_setting('t.rep1')::uuid) = 'action_required', 'student sees status');

-- ---------------------------------------------------------------- independent route
select public.zz_as(5);
select public.zz_assert((select count(*) from public.school_cases()) = 1, 'independent case never visible to school');
select public.zz_as(11);
select public.zz_expect($q$select * from public.school_cases()$q$, '42501', 'Not authorized');
select public.zz_assert((select count(*) from public.independent_cases()) = 1, 'cleared independent officer sees case');
select public.independent_update_case(current_setting('t.case3')::uuid, 'under_assessment', 'RAHASIA independen mulai', null);
select public.zz_expect(format($q$select public.independent_update_case(%L, 'closed', ' ', null)$q$, current_setting('t.case3')), '22023', 'Closure reason required');
select public.independent_update_case(current_setting('t.case3')::uuid, 'closed', 'RAHASIA selesai ditangani', 'Kasus ditutup pada tahap demonstrasi.');
select public.zz_expect(format($q$select public.independent_update_case(%L, 'in_progress', 'RAHASIA x', null)$q$, current_setting('t.case3')), '22023', 'Invalid status transition');
select public.independent_update_case(current_setting('t.case3')::uuid, 'reopened', 'RAHASIA dibuka kembali', 'Kasus dibuka kembali.');
reset role;
-- a conflict arising later (officer gains a school role) must be rejected on the next call
insert into private.memberships (user_id, role) values (public.zz_u(11), 'school');
set local role authenticated;
select public.zz_as(11);
select public.zz_assert((select count(*) from public.independent_cases()) = 0, 'dual-role independent officer loses access');
select public.zz_expect(format($q$select public.independent_update_case(%L, 'in_progress', 'RAHASIA x', null)$q$, current_setting('t.case3')), '42501', 'Not authorized');
reset role;
delete from private.memberships where user_id = public.zz_u(11) and role = 'school';

-- ---------------------------------------------------------------- school <-> government coordination (migration 37)
set local role authenticated;
select public.zz_as(5);  -- referring school officer
select public.zz_assert((select public.zz_keys(to_jsonb(t)) from public.case_timeline(current_setting('t.case1')::uuid) t limit 1)
  = 'actor,at,body,from_status,kind,student_message,to_status', 'timeline has no ids or names');
select public.zz_assert(exists (select 1 from public.case_timeline(current_setting('t.case1')::uuid)
  where kind = 'status' and to_status = 'referred' and actor = 'school'), 'school sees its referral');
select public.zz_assert(exists (select 1 from public.case_timeline(current_setting('t.case1')::uuid)
  where kind = 'assigned' and actor = 'government'), 'school sees the government picked it up');
select public.zz_assert(exists (select 1 from public.case_timeline(current_setting('t.case1')::uuid)
  where kind = 'note' and actor = 'government' and body = 'RAHASIA catatan pemerintah'), 'school sees the government note');
select public.zz_assert(exists (select 1 from public.case_timeline(current_setting('t.case1')::uuid)
  where kind = 'status' and actor = 'government' and to_status = 'in_progress' and student_message = 'Penanganan lanjutan dimulai.'), 'school sees government status and reporter message');
select public.zz_assert((select count(*) from public.case_timeline(current_setting('t.case1')::uuid) where kind = 'risk') = 3, 'three risk assessments');
select public.zz_assert(not exists (select 1 from public.case_timeline(current_setting('t.case1')::uuid)
  where actor not in ('student', 'school', 'government', 'intake')), 'actors are roles only');
select public.zz_assert((select count(*) from public.school_case_referrals()) = 1
  and (select assigned from public.school_case_referrals() limit 1), 'school sees referral picked up');
select public.zz_as(10);  -- assigned government officer
select public.zz_assert(exists (select 1 from public.case_timeline(current_setting('t.case1')::uuid)
  where kind = 'note' and actor = 'school' and body = 'RAHASIA catatan sekolah'), 'government sees the school note');
select public.zz_expect($q$select * from public.school_case_referrals()$q$, '42501', 'Not authorized');
select public.zz_as(6);  -- another school
select public.zz_expect(format($q$select * from public.case_timeline(%L)$q$, current_setting('t.case1')), '42501', 'Not authorized');
select public.zz_assert((select count(*) from public.school_case_referrals()) = 0, 'other school sees no referrals');
select public.zz_as(9);  -- supervisor, not assigned to the case
select public.zz_expect(format($q$select * from public.case_timeline(%L)$q$, current_setting('t.case1')), '42501', 'Not authorized');
select public.zz_as(8);  -- intake
select public.zz_expect(format($q$select * from public.case_timeline(%L)$q$, current_setting('t.case1')), '42501', 'Not authorized');
select public.zz_as(1);  -- the reporting student
select public.zz_expect(format($q$select * from public.case_timeline(%L)$q$, current_setting('t.case1')), '42501', 'Not authorized');
select public.zz_expect($q$select * from public.school_case_referrals()$q$, '42501', 'Not authorized');
select public.zz_as(11);  -- independent officer, case 3 only
select public.zz_assert((select count(*) from public.case_timeline(current_setting('t.case3')::uuid)) >= 3, 'independent sees own case history');
reset role;

-- ---------------------------------------------------------------- audit and internal data
select public.zz_assert((select count(*) from private.audit_log) > 0
  and exists (select 1 from private.audit_log where action = 'case_referred'), 'audit written');
select public.zz_assert(not exists (select 1 from private.audit_log
  where detail::text ilike '%RAHASIA%' or action ilike '%RAHASIA%'), 'no sensitive text in audit log');
select public.zz_assert((select count(*) from private.case_internal_notes where case_id = current_setting('t.case1')::uuid) = 2, 'internal notes stored separately');
select public.zz_assert((select count(*) from private.case_status_history
  where case_id = current_setting('t.case1')::uuid and internal_reason like '%RAHASIA%' and actor_id is not null) >= 5, 'history keeps internal reasons');
select public.zz_expect($q$update private.audit_log set action = 'x'$q$, '42501', 'Append-only table: audit_log');
select public.zz_expect($q$delete from private.audit_log$q$, '42501', 'Append-only table: audit_log');
select public.zz_expect($q$truncate private.audit_log$q$, '42501', 'Append-only table: audit_log');
select public.zz_expect($q$update private.case_status_history set internal_reason = 'x'$q$, '42501', 'Append-only table: case_status_history');
set local role authenticated;
select public.zz_as(1);
select public.zz_expect($q$update private.audit_log set action = 'x'$q$, '42501', 'permission denied for table audit_log');
select public.zz_expect($q$select * from private.audit_log$q$, '42501', 'permission denied for table audit_log');
select public.zz_expect($q$select * from private.case_internal_notes$q$, '42501', 'permission denied for table case_internal_notes');
select public.zz_expect($q$select * from public.stories$q$, '42501', 'permission denied for table stories');
reset role;

rollback;
