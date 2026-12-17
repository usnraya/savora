-- SAVORA 28: SMP app polish. Additive only.
-- 1. More cities and regencies for SMP self sign-up and the regional Rank (every province has at least
--    its capital). Codes follow the Kemendagri area codes; the list is for the demo, not an official register.
-- 2. Safe Space support becomes visible to the people involved, still without counts:
--    my_story_supports()   - which support I sent to each story (so the button shows it was sent);
--    my_received_supports() - which kinds of support my own published stories received (no numbers, no names).

insert into private.regions (code, name, kind, province_code) values
  ('11', 'Aceh', 'provinsi', null),
  ('12', 'Sumatera Utara', 'provinsi', null),
  ('13', 'Sumatera Barat', 'provinsi', null),
  ('14', 'Riau', 'provinsi', null),
  ('15', 'Jambi', 'provinsi', null),
  ('16', 'Sumatera Selatan', 'provinsi', null),
  ('17', 'Bengkulu', 'provinsi', null),
  ('18', 'Lampung', 'provinsi', null),
  ('19', 'Kepulauan Bangka Belitung', 'provinsi', null),
  ('21', 'Kepulauan Riau', 'provinsi', null),
  ('31', 'DKI Jakarta', 'provinsi', null),
  ('32', 'Jawa Barat', 'provinsi', null),
  ('33', 'Jawa Tengah', 'provinsi', null),
  ('34', 'DI Yogyakarta', 'provinsi', null),
  ('35', 'Jawa Timur', 'provinsi', null),
  ('36', 'Banten', 'provinsi', null),
  ('51', 'Bali', 'provinsi', null),
  ('52', 'Nusa Tenggara Barat', 'provinsi', null),
  ('53', 'Nusa Tenggara Timur', 'provinsi', null),
  ('61', 'Kalimantan Barat', 'provinsi', null),
  ('62', 'Kalimantan Tengah', 'provinsi', null),
  ('63', 'Kalimantan Selatan', 'provinsi', null),
  ('64', 'Kalimantan Timur', 'provinsi', null),
  ('65', 'Kalimantan Utara', 'provinsi', null),
  ('71', 'Sulawesi Utara', 'provinsi', null),
  ('72', 'Sulawesi Tengah', 'provinsi', null),
  ('73', 'Sulawesi Selatan', 'provinsi', null),
  ('74', 'Sulawesi Tenggara', 'provinsi', null),
  ('75', 'Gorontalo', 'provinsi', null),
  ('76', 'Sulawesi Barat', 'provinsi', null),
  ('81', 'Maluku', 'provinsi', null),
  ('82', 'Maluku Utara', 'provinsi', null),
  ('91', 'Papua', 'provinsi', null)
on conflict (code) do nothing;

insert into private.regions (code, name, kind, province_code) values
  ('1171', 'Kota Banda Aceh', 'kota', '11'),
  ('1275', 'Kota Medan', 'kota', '12'),
  ('1371', 'Kota Padang', 'kota', '13'),
  ('1471', 'Kota Pekanbaru', 'kota', '14'),
  ('1571', 'Kota Jambi', 'kota', '15'),
  ('1671', 'Kota Palembang', 'kota', '16'),
  ('1771', 'Kota Bengkulu', 'kota', '17'),
  ('1871', 'Kota Bandar Lampung', 'kota', '18'),
  ('1971', 'Kota Pangkalpinang', 'kota', '19'),
  ('2171', 'Kota Batam', 'kota', '21'),
  ('2172', 'Kota Tanjungpinang', 'kota', '21'),
  ('3171', 'Kota Jakarta Selatan', 'kota', '31'),
  ('3172', 'Kota Jakarta Timur', 'kota', '31'),
  ('3173', 'Kota Jakarta Pusat', 'kota', '31'),
  ('3174', 'Kota Jakarta Barat', 'kota', '31'),
  ('3175', 'Kota Jakarta Utara', 'kota', '31'),
  ('3201', 'Kabupaten Bogor', 'kota', '32'),
  ('3204', 'Kabupaten Bandung', 'kota', '32'),
  ('3216', 'Kabupaten Bekasi', 'kota', '32'),
  ('3271', 'Kota Bogor', 'kota', '32'),
  ('3273', 'Kota Bandung', 'kota', '32'),
  ('3275', 'Kota Bekasi', 'kota', '32'),
  ('3276', 'Kota Depok', 'kota', '32'),
  ('3372', 'Kota Surakarta', 'kota', '33'),
  ('3374', 'Kota Semarang', 'kota', '33'),
  ('3402', 'Kabupaten Bantul', 'kota', '34'),
  ('3404', 'Kabupaten Sleman', 'kota', '34'),
  ('3471', 'Kota Yogyakarta', 'kota', '34'),
  ('3515', 'Kabupaten Sidoarjo', 'kota', '35'),
  ('3573', 'Kota Malang', 'kota', '35'),
  ('3578', 'Kota Surabaya', 'kota', '35'),
  ('3603', 'Kabupaten Tangerang', 'kota', '36'),
  ('3671', 'Kota Tangerang', 'kota', '36'),
  ('3673', 'Kota Serang', 'kota', '36'),
  ('3674', 'Kota Tangerang Selatan', 'kota', '36'),
  ('5103', 'Kabupaten Badung', 'kota', '51'),
  ('5171', 'Kota Denpasar', 'kota', '51'),
  ('5271', 'Kota Mataram', 'kota', '52'),
  ('5371', 'Kota Kupang', 'kota', '53'),
  ('6171', 'Kota Pontianak', 'kota', '61'),
  ('6271', 'Kota Palangka Raya', 'kota', '62'),
  ('6371', 'Kota Banjarmasin', 'kota', '63'),
  ('6471', 'Kota Balikpapan', 'kota', '64'),
  ('6472', 'Kota Samarinda', 'kota', '64'),
  ('6571', 'Kota Tarakan', 'kota', '65'),
  ('7171', 'Kota Manado', 'kota', '71'),
  ('7271', 'Kota Palu', 'kota', '72'),
  ('7371', 'Kota Makassar', 'kota', '73'),
  ('7471', 'Kota Kendari', 'kota', '74'),
  ('7571', 'Kota Gorontalo', 'kota', '75'),
  ('7604', 'Kabupaten Mamuju', 'kota', '76'),
  ('8171', 'Kota Ambon', 'kota', '81'),
  ('8271', 'Kota Ternate', 'kota', '82'),
  ('9171', 'Kota Jayapura', 'kota', '91')
on conflict (code) do nothing;

-- Which support I sent, per story (only my own rows).
create or replace function public.my_story_supports()
returns table (story_id uuid, support_key text)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_role('student');
begin
  if not private.can_socialize() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  return query select s.story_id, s.support_key from private.story_supports s where s.user_id = v_uid;
end $$;

-- Kinds of support my own stories received. Distinct kinds only: no counts, no supporter identity.
create or replace function public.my_received_supports()
returns table (story_id uuid, support_key text)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_role('student');
begin
  return query
    select distinct s.story_id, s.support_key
    from private.story_supports s join public.stories st on st.id = s.story_id
    where st.author_id = v_uid and st.state = 'published' and s.user_id <> v_uid;
end $$;

revoke all on function public.my_story_supports(), public.my_received_supports() from public, anon, authenticated;
grant execute on function public.my_story_supports(), public.my_received_supports() to authenticated;
