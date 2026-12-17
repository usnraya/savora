-- Students may type their own rank name (product owner request, 16 Dec 2026). The name is public to
-- peers of the same level and grade, so it is checked here, not only in the browser:
--   * 3-16 characters, letters, digits and single spaces only (no symbols, links or @).
--   * At most 3 digits in total (no phone numbers).
--   * Rude words, contact/app words and staff-like words are refused, also with simple
--     letter-for-digit tricks (4=a, 3=e, 1=i, 0=o, 5=s, 7=t) and spaces removed.
--   * Unique, ignoring case and spaces, so nobody can copy another student's name.
-- An animal is still chosen for the avatar. Earlier list-based names keep working.

-- anywhere = blocked inside other words too; otherwise only as a whole word (short words that occur in normal names).
create table private.rank_blocked_words (word text primary key, anywhere boolean not null default true);
alter table private.rank_blocked_words enable row level security;
revoke all on private.rank_blocked_words from public, anon, authenticated;
insert into private.rank_blocked_words (word) values
  ('anjing'), ('anjir'), ('anjrit'), ('babi'), ('bangsat'), ('bajingan'), ('brengsek'), ('goblok'), ('goblog'), ('tolol'),
  ('bodoh'), ('idiot'), ('bego'), ('kampret'), ('keparat'), ('sialan'), ('setan'), ('iblis'), ('monyet'), ('kunyuk'),
  ('tai'), ('taik'), ('asu'), ('jancok'), ('jancuk'), ('cuk'), ('kontol'), ('memek'), ('ngentot'), ('entot'), ('pepek'),
  ('perek'), ('lonte'), ('pelacur'), ('jablay'), ('bokep'), ('sange'), ('coli'), ('ngewe'), ('titit'), ('pantat'),
  ('fuck'), ('shit'), ('bitch'), ('dick'), ('pussy'), ('porn'), ('sex'), ('seks'), ('nude'), ('bugil'), ('telanjang'),
  ('kafir'), ('cina'), ('negro'), ('nazi'), ('bunuh'), ('mati'), ('narkoba'), ('judi'), ('slot'), ('gacor'),
  ('whatsapp'), ('wa'), ('telegram'), ('instagram'), ('ig'), ('tiktok'), ('line'), ('facebook'), ('fb'), ('discord'),
  ('youtube'), ('snapchat'), ('http'), ('www'), ('com'), ('nomor'), ('hp'), ('telp'), ('alamat'),
  ('admin'), ('moderator'), ('guru'), ('kepsek'), ('polisi'), ('savora'), ('official'), ('resmi');
update private.rank_blocked_words set anywhere = false
where word in ('wa', 'ig', 'fb', 'hp', 'cuk', 'asu', 'tai', 'line', 'mati', 'cina', 'com', 'slot', 'judi', 'bego', 'setan', 'guru', 'resmi', 'telp', 'nomor', 'alamat');

alter table private.rank_names
  alter column word drop not null,
  alter column num drop not null,
  add column custom text,
  add constraint rank_names_has_name check (custom is not null or (word is not null and num is not null));
create unique index rank_names_custom_unique on private.rank_names (lower(replace(custom, ' ', ''))) where custom is not null;

-- Returns null when the name is fine, otherwise a short reason code.
create or replace function private.rank_name_problem(p_name text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  v text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  squashed text;
  plain text;
begin
  if char_length(v) < 3 or char_length(v) > 16 or v !~ '^[A-Za-z0-9 ]+$' then return 'format'; end if;
  if char_length(regexp_replace(v, '[^0-9]', '', 'g')) > 3 then return 'angka'; end if;
  squashed := lower(replace(v, ' ', ''));
  plain := translate(squashed, '4310579', 'aeiosst');
  if exists (select 1 from private.rank_blocked_words b
             where (b.anywhere and (position(b.word in squashed) > 0 or position(b.word in plain) > 0))
                or (not b.anywhere and (b.word = any (string_to_array(lower(v), ' '))
                                        or b.word = any (string_to_array(translate(lower(v), '4310579', 'aeiosst'), ' '))))) then
    return 'kata';
  end if;
  return null;
end $$;

create or replace function private.rank_name(p_user uuid, out pseudonym text, out avatar text)
language plpgsql stable security definer set search_path = '' as $$
declare c private.rank_names;
begin
  select * into c from private.rank_names where user_id = p_user;
  if found then
    avatar := c.animal;
    pseudonym := coalesce(c.custom, initcap(c.animal) || ' ' || c.word || ' ' || lpad(c.num::text, 2, '0'));
  else
    select i.pseudonym, i.avatar into pseudonym, avatar from private.rank_identity(p_user) i;
  end if;
end $$;

drop function if exists public.set_rank_name(text, text, smallint);

create or replace function public.set_rank_name(p_animal text, p_name text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me record;
  v text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_problem text;
  v_result text;
begin
  select * into me from private.league_require();
  if p_animal is null or p_animal not in ('rubah', 'burung', 'kucing', 'panda', 'penyu', 'rusa', 'koala', 'paus') then
    raise exception 'Invalid name' using errcode = '22023';
  end if;
  v_problem := private.rank_name_problem(v);
  if v_problem = 'kata' then raise exception 'Name not allowed' using errcode = '22023'; end if;
  if v_problem is not null then raise exception 'Invalid name' using errcode = '22023'; end if;
  begin
    insert into private.rank_names (user_id, animal, custom) values (me.user_id, p_animal, v)
    on conflict (user_id) do update set animal = excluded.animal, custom = excluded.custom, word = null, num = null, updated_at = now();
  exception when unique_violation then
    raise exception 'Name taken' using errcode = '23505';
  end;
  select n.pseudonym into v_result from private.rank_name(me.user_id) n;
  return v_result;
end $$;

create or replace function public.my_rank_name() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me record; n record; c private.rank_names;
begin
  select * into me from private.league_require();
  select * into n from private.rank_name(me.user_id);
  select * into c from private.rank_names where user_id = me.user_id;
  return jsonb_build_object('pseudonym', n.pseudonym, 'avatar', n.avatar, 'chosen', c.user_id is not null);
end $$;

revoke all on function private.rank_name_problem(text), private.rank_name(uuid) from public, anon, authenticated;
revoke all on function public.set_rank_name(text, text), public.my_rank_name() from public, anon;
grant execute on function public.set_rank_name(text, text), public.my_rank_name() to authenticated;
