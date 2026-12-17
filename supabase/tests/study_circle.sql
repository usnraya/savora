-- UNVERIFIED. Fictional fixtures; one rolled-back transaction after migrations through 20261214000009.
begin;
create function public.zz_u(n integer) returns uuid language sql immutable as $$ select ('75000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;
create function public.zz_as(n integer) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claim.sub', public.zz_u(n)::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', public.zz_u(n), 'role', 'authenticated')::text, true);
end $$;
create function public.zz_assert(p_ok boolean, p_msg text) returns void language plpgsql as $$ begin
  if p_ok is not true then raise exception 'ASSERT FAILED: %', p_msg; end if;
end $$;
create function public.zz_expect(p_sql text, p_state text, p_msg text) returns void language plpgsql as $$
declare v_failed boolean := false; v_state text; v_text text;
begin
  begin execute p_sql; exception when others then v_failed := true; v_state := sqlstate; v_text := sqlerrm; end;
  if not v_failed then raise exception 'EXPECTED FAILURE, got success: %', p_sql; end if;
  if v_state <> p_state or v_text not like p_msg then raise exception 'WRONG ERROR for %: expected % / %, got % / %', p_sql, p_state, p_msg, v_state, v_text; end if;
end $$;
grant execute on function public.zz_u(integer), public.zz_as(integer), public.zz_assert(boolean, text), public.zz_expect(text, text, text) to anon, authenticated;

-- 1 SMP grade 8 (14y)  2 SMP grade 7 but age 12 (below the 13+ rule)  3 SD grade 5  4 moderator  5 SMA grade 11  6 SMP not demo
insert into auth.users (id) select public.zz_u(n) from generate_series(1, 6) n;
insert into private.memberships (user_id, role) values (public.zz_u(1), 'student'), (public.zz_u(2), 'student'), (public.zz_u(3), 'student'), (public.zz_u(4), 'moderator'), (public.zz_u(5), 'student'), (public.zz_u(6), 'student');
insert into private.student_profiles (user_id, birth_date, grade) values
  (public.zz_u(1), (current_date - interval '14 years')::date, 8), (public.zz_u(2), (current_date - interval '12 years')::date, 7),
  (public.zz_u(3), (current_date - interval '10 years')::date, 5), (public.zz_u(5), (current_date - interval '16 years')::date, 11),
  (public.zz_u(6), (current_date - interval '14 years')::date, 8);
insert into private.demo_accounts (user_id) select public.zz_u(n) from generate_series(1, 5) n;
update private.application_settings set value = 'true' where key = 'demo_mode';

select public.zz_assert(not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'private' and c.relname in ('study_posts', 'study_replies') and not c.relrowsecurity), 'RLS on');
select public.zz_assert(has_function_privilege('authenticated', 'public.submit_study_post(text,text)', 'execute') and not has_function_privilege('anon', 'public.submit_study_post(text,text)', 'execute') and not has_function_privilege('authenticated', 'private.require_studier()', 'execute'), 'grants');

set local role authenticated;
select public.zz_as(3);
select public.zz_expect($q$select public.submit_study_post('matematika', 'Pertanyaan')$q$, '42501', 'Not authorized');
select public.zz_as(2);
select public.zz_expect($q$select public.submit_study_post('matematika', 'Pertanyaan')$q$, '42501', 'Not authorized');
select public.zz_expect($q$select * from public.list_study_posts()$q$, '42501', 'Not authorized');
select public.zz_as(3);
select public.zz_expect($q$select * from public.list_study_posts()$q$, '42501', 'Not authorized');
select public.zz_as(6);
select public.zz_expect($q$select * from public.list_study_posts()$q$, '42501', 'Demo mode required');
select public.zz_as(4);
select public.zz_expect($q$select public.submit_study_post('matematika', 'Pertanyaan')$q$, '42501', 'Not authorized');
select public.zz_as(1);
select public.zz_expect($q$select * from private.study_posts$q$, '42501', 'permission denied for table study_posts');
select public.zz_expect($q$select public.submit_study_post('seni', 'Pertanyaan')$q$, '22023', 'Invalid topic');
select public.zz_expect($q$select public.submit_study_post('matematika', '   ')$q$, '22023', 'Invalid body');
select set_config('t.post', public.submit_study_post('matematika', 'Bagaimana cara menyelesaikan 3x + 2 = 11?')::text, true);
select public.zz_assert((select count(*) from public.list_study_posts()) = 0, 'pending is not listed');
select public.zz_assert((select count(*) from public.my_study_posts() where status = 'pending_review') = 1, 'author sees pending');
select public.zz_expect($q$select public.submit_study_reply(current_setting('t.post')::uuid, 'Kurangi 2 lalu bagi 3.')$q$, '22023', 'Post not available');
select public.zz_as(4);
select public.zz_assert((select count(*) from public.study_moderation_queue() where kind = 'post') >= 1, 'moderator sees queue');
select public.zz_assert((select string_agg(k, ',' order by k) from jsonb_object_keys(to_jsonb((select q from public.study_moderation_queue() q where q.item_id = current_setting('t.post')::uuid))) k) = 'body,created_at,item_id,kind,post_id,status,topic', 'queue has no author');
select public.zz_expect($q$select public.moderate_study_post(current_setting('t.post')::uuid, 'request_revision', null)$q$, '22023', 'Revision explanation required');
select public.zz_expect($q$select public.moderate_study_post(current_setting('t.post')::uuid, 'like', null)$q$, '22023', 'Invalid decision');
select public.moderate_study_post(current_setting('t.post')::uuid, 'request_revision', 'Tambahkan apa yang sudah kamu coba.');
select public.zz_as(5);
select public.zz_expect($q$select public.moderate_study_post(current_setting('t.post')::uuid, 'publish', null)$q$, '42501', 'Not authorized');
select public.zz_as(1);
select public.zz_assert((select count(*) from public.my_study_posts() where status = 'needs_revision' and revision_message like 'Tambahkan%') = 1, 'revision message visible');
select public.resubmit_study_post(current_setting('t.post')::uuid, 'Saya coba 3x = 11 - 2, bingung langkah berikutnya.');
select public.zz_expect($q$select public.resubmit_study_post(current_setting('t.post')::uuid, 'Lagi')$q$, '22023', 'Post not revisable');
select public.zz_as(4);
select public.moderate_study_post(current_setting('t.post')::uuid, 'publish', null);
select public.zz_expect($q$select public.moderate_study_post(current_setting('t.post')::uuid, 'reject', null)$q$, '22023', 'Invalid post transition');
-- another eligible student (grade 11) can read and answer.
select public.zz_as(5);
select public.zz_assert((select count(*) from public.list_study_posts('matematika')) = 1 and (select count(*) from public.list_study_posts('ipa')) = 0, 'topic filter');
select public.zz_assert((select string_agg(k, ',' order by k) from jsonb_object_keys(to_jsonb((select p from public.list_study_posts() p limit 1))) k) = 'alias,body,id,published_at,topic', 'list exposes no author');
select public.zz_assert((select alias ~ '^[A-Za-z]+ [A-Za-z]+ [0-9]{4}$' from public.list_study_posts() limit 1), 'alias shape');
select set_config('t.reply', public.submit_study_reply(current_setting('t.post')::uuid, 'Kurangi kedua ruas dengan 2 lalu bagi 3, x = 3.')::text, true);
select public.zz_assert((select count(*) from public.list_study_replies(current_setting('t.post')::uuid)) = 0, 'unmoderated reply hidden');
select public.zz_as(1);
select public.zz_expect($q$select public.moderate_study_reply(current_setting('t.reply')::uuid, 'approve')$q$, '42501', 'Not authorized');
select public.zz_as(4);
select public.moderate_study_reply(current_setting('t.reply')::uuid, 'approve');
select public.zz_expect($q$select public.moderate_study_reply(current_setting('t.reply')::uuid, 'approve')$q$, '22023', 'Reply not pending');
select public.zz_as(1);
select public.zz_assert((select count(*) from public.list_study_replies(current_setting('t.post')::uuid)) = 1 and (select string_agg(k, ',' order by k) from jsonb_object_keys(to_jsonb((select r from public.list_study_replies(current_setting('t.post')::uuid) r limit 1))) k) = 'body,id,published_at', 'reply visible, minimal');
reset role;
select public.zz_assert(not exists (select 1 from private.audit_log where action like 'study%' and detail::text ~* 'Kurangi|Saya coba|3x'), 'no free text in audit');
rollback;
