-- SMA learning XP, levels and class rank, the same way SD and SMP already work.
--
-- XP is derived from existing completions: 10 XP for every SMA lesson finished with all answers
-- right (the same reward SD and SMP give). Nothing is backfilled or rewritten; this migration only
-- adds a level table and functions, and teaches learning_rank to score SMA students.

create table if not exists private.sma_levels (
  level integer primary key check (level > 0),
  min_xp integer not null unique check (min_xp >= 0)
);
alter table private.sma_levels enable row level security;
revoke all on private.sma_levels from public, anon, authenticated;
insert into private.sma_levels (level, min_xp) values
  (1, 0), (2, 10), (3, 20), (4, 40), (5, 55), (6, 70)
on conflict do nothing;

create or replace function private.sma_total_xp(p_user uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select (10 * count(*))::integer from private.sma_completions c where c.user_id = p_user
$$;

create or replace function public.my_sma_progress()
returns table (total_xp integer, level integer, level_min_xp integer, next_level_xp integer, completed_quizzes text[])
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_sma(); v_xp integer; v_level integer;
begin
  v_xp := private.sma_total_xp(v_uid);
  select max(l.level) into v_level from private.sma_levels l where l.min_xp <= v_xp;
  return query select
    v_xp, v_level,
    (select l.min_xp from private.sma_levels l where l.level = v_level),
    (select min(l.min_xp) from private.sma_levels l where l.min_xp > v_xp),
    coalesce((select array_agg(c.quiz_id order by c.quiz_id) from private.sma_completions c where c.user_id = v_uid), '{}'::text[]);
end $$;

-- Same as migration 32, except the XP source now covers SMA as well.
create or replace function public.learning_rank(p_scope text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me record;
  v_region text;
  v_school uuid;
  v_result jsonb;
begin
  select * into me from private.league_require();
  if p_scope is null or p_scope not in ('sekolah', 'kota', 'provinsi', 'nasional') then
    raise exception 'Invalid scope' using errcode = '22023';
  end if;
  if p_scope = 'sekolah' then
    v_school := private.rank_school(me.user_id);
    if v_school is null then
      return jsonb_build_object('scope', p_scope, 'region', null, 'rows', '[]'::jsonb, 'me', null, 'total', 0,
        'level', me.level, 'grade', me.grade, 'locked', true,
        'hidden', exists (select 1 from private.rank_hidden h where h.user_id = me.user_id));
    end if;
  else
    v_region := case p_scope when 'kota' then me.city when 'provinsi' then me.province else 'ID' end;
    if v_region is null then
      return jsonb_build_object('scope', p_scope, 'region', null, 'rows', '[]'::jsonb, 'me', null, 'total', 0,
        'level', me.level, 'grade', me.grade, 'hidden', exists (select 1 from private.rank_hidden h where h.user_id = me.user_id));
    end if;
  end if;

  with students as (
    select s.uid from (
      select p.user_id as uid from private.student_profiles p
      union select sm.account_id from private.student_memberships sm) s
  ), peers as (
    select st.uid from students st
    cross join lateral private.league_identity(st.uid) i
    where i.level = me.level and i.grade = me.grade
      and (p_scope = 'nasional'
        or (p_scope = 'kota' and i.city = v_region)
        or (p_scope = 'provinsi' and i.province = v_region)
        or (p_scope = 'sekolah' and private.rank_school(st.uid) = v_school))
      and not exists (select 1 from private.rank_hidden h where h.user_id = st.uid)
  ), scored as (
    select p.uid, n.pseudonym, n.avatar,
      case me.level
        when 'sd' then private.learning_total_xp(p.uid)
        when 'smp' then private.smp_total_xp(p.uid)
        else private.sma_total_xp(p.uid) end as xp
    from peers p cross join lateral private.rank_name(p.uid) n
  ), ranked as (
    select s.*, row_number() over (order by s.xp desc, s.pseudonym, s.uid)::integer as rank
    from scored s where s.xp > 0
  )
  select jsonb_build_object(
    'rows', coalesce((select jsonb_agg(jsonb_build_object('rank', r.rank, 'pseudonym', r.pseudonym, 'avatar', r.avatar,
              'xp', r.xp, 'me', r.uid = me.user_id) order by r.rank) from ranked r where r.rank <= 50), '[]'::jsonb),
    'me', (select jsonb_build_object('rank', r.rank, 'xp', r.xp) from ranked r where r.uid = me.user_id),
    'total', (select count(*) from ranked))
  into v_result;

  return v_result || jsonb_build_object(
    'scope', p_scope, 'level', me.level, 'grade', me.grade,
    'region', case p_scope when 'nasional' then 'Indonesia'
      when 'sekolah' then (select s.name from private.schools s where s.id = v_school)
      else (select r.name from private.regions r where r.code = v_region) end,
    'hidden', exists (select 1 from private.rank_hidden h where h.user_id = me.user_id),
    'my_name', (select n.pseudonym from private.rank_name(me.user_id) n));
end $$;

revoke all on function private.sma_total_xp(uuid) from public, anon, authenticated;
revoke all on function public.my_sma_progress(), public.learning_rank(text) from public, anon;
grant execute on function public.my_sma_progress(), public.learning_rank(text) to authenticated;
