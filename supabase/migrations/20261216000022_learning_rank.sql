-- Simple class rank from ordinary learning XP (product owner request, 16 Dec 2026). Replaces the
-- separate SAVORA League screens in the app; league tables from migrations 20-21 stay but are unused.
--   * Only students of the same level AND grade are compared (SD never sees SMP/SMA).
--   * Scopes: city, province, national, from the (fictional) school region.
--   * Shown: rank, auto pseudonym, animal avatar key, XP. No real names, schools or contacts.
--   * Anyone can hide themselves (private.rank_hidden). XP itself is never changed here.

create table private.rank_hidden (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table private.rank_hidden enable row level security;
revoke all on private.rank_hidden from public, anon, authenticated;

-- Stable pseudonym and avatar derived from the user id, so nobody types or picks a name.
create or replace function private.rank_identity(p_user uuid, out pseudonym text, out avatar text)
language plpgsql immutable set search_path = '' as $$
declare
  h text := md5(p_user::text);
  a text[] := array['Biru', 'Cerah', 'Ceria', 'Gesit', 'Hijau', 'Jingga', 'Lincah', 'Pintar', 'Riang', 'Teliti', 'Tenang', 'Ungu'];
  b text[] := array['Rubah', 'Burung', 'Kucing', 'Panda', 'Penyu', 'Rusa', 'Koala', 'Paus'];
  keys text[] := array['rubah', 'burung', 'kucing', 'panda', 'penyu', 'rusa', 'koala', 'paus'];
  i integer := ('x' || substr(h, 1, 4))::bit(16)::integer % 8;
begin
  pseudonym := b[1 + i] || ' ' || a[1 + ('x' || substr(h, 5, 4))::bit(16)::integer % 12] || ' '
    || lpad((('x' || substr(h, 9, 4))::bit(16)::integer % 100)::text, 2, '0');
  avatar := keys[1 + i];
end $$;

create or replace function public.learning_rank(p_scope text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me record;
  v_region text;
  v_result jsonb;
begin
  select * into me from private.league_require();
  if p_scope is null or p_scope not in ('kota', 'provinsi', 'nasional') then
    raise exception 'Invalid scope' using errcode = '22023';
  end if;
  v_region := case p_scope when 'kota' then me.city when 'provinsi' then me.province else 'ID' end;
  if v_region is null then
    return jsonb_build_object('scope', p_scope, 'region', null, 'rows', '[]'::jsonb, 'me', null, 'total', 0,
      'level', me.level, 'grade', me.grade, 'hidden', exists (select 1 from private.rank_hidden h where h.user_id = me.user_id));
  end if;

  with students as (
    select s.uid from (
      select p.user_id as uid from private.student_profiles p
      union select sm.account_id from private.student_memberships sm) s
  ), peers as (
    select st.uid, i.city, i.province from students st
    cross join lateral private.league_identity(st.uid) i
    where i.level = me.level and i.grade = me.grade
      and (p_scope = 'nasional' or (p_scope = 'kota' and i.city = v_region) or (p_scope = 'provinsi' and i.province = v_region))
      and not exists (select 1 from private.rank_hidden h where h.user_id = st.uid)
  ), scored as (
    select p.uid, n.pseudonym, n.avatar,
      case when me.level = 'sd' then private.learning_total_xp(p.uid) else private.smp_total_xp(p.uid) end as xp
    from peers p cross join lateral private.rank_identity(p.uid) n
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
    'region', case when p_scope = 'nasional' then 'Indonesia' else (select r.name from private.regions r where r.code = v_region) end,
    'hidden', exists (select 1 from private.rank_hidden h where h.user_id = me.user_id),
    'my_name', (select n.pseudonym from private.rank_identity(me.user_id) n));
end $$;

create or replace function public.set_rank_visibility(p_visible boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare me record;
begin
  select * into me from private.league_require();
  if p_visible is null then raise exception 'Invalid value' using errcode = '22023'; end if;
  if p_visible then
    delete from private.rank_hidden where user_id = me.user_id;
  else
    insert into private.rank_hidden (user_id) values (me.user_id) on conflict do nothing;
  end if;
  return p_visible;
end $$;

revoke all on function private.rank_identity(uuid) from public, anon, authenticated;
revoke all on function public.learning_rank(text), public.set_rank_visibility(boolean) from public, anon;
grant execute on function public.learning_rank(text), public.set_rank_visibility(boolean) to authenticated;
