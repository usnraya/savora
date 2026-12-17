-- Students choose their rank name from safe lists (animal + word + number). No free text, so no real
-- names or rude words. Without a choice the automatic name from migration 22 stays.

create table private.rank_names (
  user_id uuid primary key references auth.users(id) on delete cascade,
  animal text not null check (animal in ('rubah', 'burung', 'kucing', 'panda', 'penyu', 'rusa', 'koala', 'paus')),
  word text not null check (word in ('Biru', 'Cerah', 'Ceria', 'Gesit', 'Hijau', 'Jingga', 'Lincah', 'Pintar', 'Riang', 'Teliti', 'Tenang', 'Ungu')),
  num smallint not null check (num between 0 and 99),
  updated_at timestamptz not null default now()
);
alter table private.rank_names enable row level security;
revoke all on private.rank_names from public, anon, authenticated;

create or replace function private.rank_name(p_user uuid, out pseudonym text, out avatar text)
language plpgsql stable security definer set search_path = '' as $$
declare c private.rank_names;
begin
  select * into c from private.rank_names where user_id = p_user;
  if found then
    avatar := c.animal;
    pseudonym := initcap(c.animal) || ' ' || c.word || ' ' || lpad(c.num::text, 2, '0');
  else
    select i.pseudonym, i.avatar into pseudonym, avatar from private.rank_identity(p_user) i;
  end if;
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
    'region', case when p_scope = 'nasional' then 'Indonesia' else (select r.name from private.regions r where r.code = v_region) end,
    'hidden', exists (select 1 from private.rank_hidden h where h.user_id = me.user_id),
    'my_name', (select n.pseudonym from private.rank_name(me.user_id) n));
end $$;

create or replace function public.my_rank_name() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me record; n record; c private.rank_names;
begin
  select * into me from private.league_require();
  select * into n from private.rank_name(me.user_id);
  select * into c from private.rank_names where user_id = me.user_id;
  return jsonb_build_object('pseudonym', n.pseudonym, 'avatar', n.avatar, 'chosen', c.user_id is not null,
    'word', coalesce(c.word, split_part(n.pseudonym, ' ', 2)),
    'num', coalesce(c.num, nullif(split_part(n.pseudonym, ' ', 3), '')::smallint));
end $$;

create or replace function public.set_rank_name(p_animal text, p_word text, p_num smallint) returns text
language plpgsql security definer set search_path = '' as $$
declare me record; v text;
begin
  select * into me from private.league_require();
  if p_animal is null or p_word is null or p_num is null then raise exception 'Invalid name' using errcode = '22023'; end if;
  begin
    insert into private.rank_names (user_id, animal, word, num) values (me.user_id, p_animal, p_word, p_num)
    on conflict (user_id) do update set animal = excluded.animal, word = excluded.word, num = excluded.num, updated_at = now();
  exception when check_violation then
    raise exception 'Invalid name' using errcode = '22023';
  end;
  select n.pseudonym into v from private.rank_name(me.user_id) n;
  return v;
end $$;

revoke all on function private.rank_name(uuid) from public, anon, authenticated;
revoke all on function public.my_rank_name(), public.set_rank_name(text, text, smallint) from public, anon;
grant execute on function public.my_rank_name(), public.set_rank_name(text, text, smallint) to authenticated;
