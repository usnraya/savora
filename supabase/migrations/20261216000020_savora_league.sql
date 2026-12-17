-- SAVORA League: optional, pseudonymous academic competition for SD, SMP and SMA. Additive.
-- Product rule change (2026-12-16, requested by the product owner): leaderboards are allowed ONLY inside
-- this opt-in league. Learning XP, levels, badges and Safe Space are untouched and never feed the league.
--
-- Trust model
--   * Level, grade and region come only from trusted tables (school membership or legacy demo profile).
--   * Players never send scores, ratings or outcomes: only answers for a match they belong to, once.
--   * The database grades answers, settles matches (idempotent, row-locked) and writes every rating
--     change as a transaction row with unique (match, user).
--   * Correct answers of ranked questions are never returned, not even after settlement.
--   * Leaderboards contain only an auto-generated pseudonym, an avatar key, rating and tier.
--   * Players of different levels or grades are never matched together.
--   * No inactivity decay: a rating changes only through a settled match or a season soft reset.

-- ---------------------------------------------------------------------------------------------
-- 1. Regions (coarse: province and city/regency only) and school/institution placement
-- ---------------------------------------------------------------------------------------------
create table private.regions (
  code text primary key check (code ~ '^[0-9]{2}([0-9]{2})?$'),
  name text not null check (length(name) between 3 and 60),
  kind text not null check (kind in ('provinsi', 'kota')),
  province_code text references private.regions(code),
  check ((kind = 'provinsi') = (province_code is null))
);
insert into private.regions (code, name, kind, province_code) values
  ('31', 'DKI Jakarta', 'provinsi', null),
  ('32', 'Jawa Barat', 'provinsi', null),
  ('35', 'Jawa Timur', 'provinsi', null),
  ('51', 'Bali', 'provinsi', null),
  ('73', 'Sulawesi Selatan', 'provinsi', null),
  ('3171', 'Kota Jakarta Selatan', 'kota', '31'),
  ('3201', 'Kabupaten Bogor', 'kota', '32'),
  ('3273', 'Kota Bandung', 'kota', '32'),
  ('3578', 'Kota Surabaya', 'kota', '35'),
  ('5171', 'Kota Denpasar', 'kota', '51'),
  ('7371', 'Kota Makassar', 'kota', '73');

alter table private.schools add column if not exists region_code text references private.regions(code);
alter table private.institutions add column if not exists region_code text references private.regions(code);
-- Fictional demo schools get a fictional placement. Real schools are placed by a trusted operator.
update private.schools set region_code = '3273' where region_code is null and name in ('SD Fiktif Pelangi', 'SMP Fiktif Mentari');
update private.schools set region_code = '3578' where region_code is null and name = 'SMA Fiktif Samudra';
update private.institutions set region_code = '3273' where region_code is null and id = '72000000-0000-4000-8000-000000000001';

-- ---------------------------------------------------------------------------------------------
-- 2. Configuration (all balancing values live here, not in application code)
-- ---------------------------------------------------------------------------------------------
create table private.league_tiers (
  id text primary key check (id in ('kota', 'provinsi', 'nasional')),
  ordinal smallint not null unique check (ordinal between 1 and 3),   -- 3 = Tier III (entry)
  name text not null,
  min_cr integer not null check (min_cr >= 0),
  win_delta integer not null check (win_delta >= 0),
  loss_delta integer not null check (loss_delta <= 0),
  draw_delta integer not null default 0,
  promote_min_matches integer not null default 10 check (promote_min_matches >= 0),
  promote_min_accuracy numeric(4, 3) not null default 0.6 check (promote_min_accuracy between 0 and 1),
  demote_buffer integer not null default 150 check (demote_buffer >= 0)
);
insert into private.league_tiers (id, ordinal, name, min_cr, win_delta, loss_delta, draw_delta, promote_min_matches, promote_min_accuracy, demote_buffer) values
  ('kota', 3, 'Liga Kota', 0, 30, -10, 0, 10, 0.6, 0),
  ('provinsi', 2, 'Liga Provinsi', 2000, 25, -15, 0, 15, 0.65, 150),
  ('nasional', 1, 'Liga Nasional', 4000, 20, -20, 0, 0, 0, 150);

create table private.league_settings (
  key text primary key,
  value numeric not null
);
insert into private.league_settings (key, value) values
  ('start_cr', 1000), ('min_cr', 0), ('questions_per_match', 5), ('cr_window', 400),
  ('match_wait_minutes', 60), ('daily_match_limit', 8), ('soft_reset_factor', 0.5),
  ('arena_size', 4);

create table private.league_subjects (
  level text not null check (level in ('sd', 'smp', 'sma')),
  id text not null check (id in ('matematika', 'ipa', 'bahasa')),
  name text not null,
  primary key (level, id)
);
insert into private.league_subjects (level, id, name) values
  ('sd', 'matematika', 'Matematika'), ('sd', 'ipa', 'IPA'), ('sd', 'bahasa', 'Bahasa Indonesia'),
  ('smp', 'matematika', 'Matematika'), ('smp', 'ipa', 'IPA'), ('smp', 'bahasa', 'Bahasa Indonesia'),
  ('sma', 'matematika', 'Matematika'), ('sma', 'ipa', 'Sains'), ('sma', 'bahasa', 'Bahasa Indonesia');

create table private.seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(name) between 3 and 40),
  starts_on date not null,
  ends_on date not null check (ends_on > starts_on),
  status text not null check (status in ('active', 'archived', 'upcoming')),
  closed_at timestamptz
);
create unique index seasons_one_active on private.seasons ((true)) where status = 'active';
insert into private.seasons (name, starts_on, ends_on, status) values ('Musim 1', '2026-12-01', '2027-02-28', 'active');

-- ---------------------------------------------------------------------------------------------
-- 3. Players, ratings, questions, matches
-- ---------------------------------------------------------------------------------------------
create table private.competitive_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pseudonym text not null unique check (pseudonym ~ '^[A-Za-z]{3,12} [A-Za-z]{3,12} [0-9]{2}$'),
  avatar text not null check (avatar in ('rubah', 'burung', 'kucing', 'panda', 'penyu', 'rusa', 'koala', 'paus')),
  opted_in boolean not null default true,
  public_ranking boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table private.competitive_ratings (
  user_id uuid not null references private.competitive_profiles(user_id) on delete cascade,
  season_id uuid not null references private.seasons(id),
  subject text not null check (subject in ('matematika', 'ipa', 'bahasa')),
  level text not null check (level in ('sd', 'smp', 'sma')),
  grade smallint not null check (grade between 1 and 12),
  cr integer not null check (cr >= 0),
  tier text not null references private.league_tiers(id),
  matches integer not null default 0, wins integer not null default 0,
  losses integer not null default 0, draws integer not null default 0,
  tier_matches integer not null default 0,
  correct integer not null default 0, answered integer not null default 0,
  best_rank integer,
  updated_at timestamptz not null default now(),
  primary key (user_id, season_id, subject)
);
create index competitive_ratings_board on private.competitive_ratings (season_id, level, grade, subject, cr desc);

create table private.question_bank (
  id uuid primary key default gen_random_uuid(),
  level text not null check (level in ('sd', 'smp', 'sma')),
  subject text not null check (subject in ('matematika', 'ipa', 'bahasa')),
  grade_min smallint not null, grade_max smallint not null check (grade_max >= grade_min),
  difficulty smallint not null default 2 check (difficulty between 1 and 3),
  pool text not null check (pool in ('ranked', 'practice')),
  prompt text not null,
  options text[] not null check (cardinality(options) = 3),
  correct smallint not null check (correct between 0 and 2),
  explanation text not null,
  unique (level, subject, prompt)
);
create index question_bank_pick on private.question_bank (level, subject, pool);

create table private.tournaments (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references private.seasons(id),
  name text not null,
  level text not null check (level in ('sd', 'smp', 'sma')),
  kind text not null default 'piala_sabtu' check (kind in ('piala_sabtu')),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  unique (level, starts_at)
);
-- Optional Saturday Cups, 09:00–11:00 WIB.
insert into private.tournaments (season_id, name, level, starts_at, ends_at)
select s.id, 'Piala Sabtu ' || to_char(d, 'DD-MM-YYYY'), l.level,
       (d::date + time '09:00') at time zone 'Asia/Jakarta', (d::date + time '11:00') at time zone 'Asia/Jakarta'
from private.seasons s
cross join (values ('sd'), ('smp'), ('sma')) l(level)
cross join generate_series(date '2026-12-19', date '2027-02-27', interval '7 days') d
where s.status = 'active';

create table private.ranked_matches (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references private.seasons(id),
  tournament_id uuid references private.tournaments(id),
  mode text not null check (mode in ('duel', 'arena', 'piala')),
  subject text not null check (subject in ('matematika', 'ipa', 'bahasa')),
  level text not null check (level in ('sd', 'smp', 'sma')),
  grade smallint not null,
  tier text not null references private.league_tiers(id),
  capacity smallint not null check (capacity between 2 and 8),
  question_ids uuid[] not null,
  status text not null default 'open' check (status in ('open', 'settled', 'cancelled')),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  settled_at timestamptz
);
create index ranked_matches_open on private.ranked_matches (season_id, level, grade, subject, mode, tier) where status = 'open';

create table private.match_participants (
  match_id uuid not null references private.ranked_matches(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  cr_at_join integer not null,
  joined_at timestamptz not null default now(),
  answers smallint[],
  correct integer,
  submitted_at timestamptz,
  primary key (match_id, user_id)
);
create index match_participants_user on private.match_participants (user_id, joined_at desc);

-- Waiting list: a player whose run is submitted and who waits for an opponent.
create table private.matchmaking_queue (
  user_id uuid not null references auth.users(id) on delete cascade,
  match_id uuid not null references private.ranked_matches(id) on delete cascade,
  season_id uuid not null, subject text not null, level text not null, grade smallint not null,
  mode text not null, cr integer not null, enqueued_at timestamptz not null default now(),
  primary key (user_id, match_id)
);

create table private.match_results (
  match_id uuid not null references private.ranked_matches(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  outcome text not null check (outcome in ('menang', 'kalah', 'seri')),
  correct integer not null,
  cr_before integer not null, cr_after integer not null,
  tier_before text not null, tier_after text not null,
  primary key (match_id, user_id)
);

create table private.rating_transactions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  season_id uuid not null references private.seasons(id),
  subject text not null,
  match_id uuid references private.ranked_matches(id) on delete cascade,
  kind text not null check (kind in ('match', 'soft_reset')),
  delta integer not null,
  cr_after integer not null,
  created_at timestamptz not null default now()
);
create unique index rating_transactions_once on private.rating_transactions (match_id, user_id) where match_id is not null;
create unique index rating_transactions_reset_once on private.rating_transactions (user_id, season_id, subject) where kind = 'soft_reset';

create table private.leaderboard_entries (
  season_id uuid not null references private.seasons(id),
  level text not null, grade smallint not null,
  subject text not null check (subject in ('semua', 'matematika', 'ipa', 'bahasa')),
  scope text not null check (scope in ('kota', 'provinsi', 'nasional')),
  region text not null,               -- region code, or 'ID' for the national board
  user_id uuid not null references auth.users(id) on delete cascade,
  rank integer not null, prev_rank integer,
  cr integer not null, tier text not null,
  updated_at timestamptz not null default now(),
  primary key (season_id, level, grade, subject, scope, region, user_id)
);
create index leaderboard_entries_rank on private.leaderboard_entries (season_id, level, grade, subject, scope, region, rank);

create table private.regional_titles (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references private.seasons(id),
  user_id uuid not null references auth.users(id) on delete cascade,
  level text not null, grade smallint not null,
  scope text not null check (scope in ('kota', 'provinsi', 'nasional')),
  region text not null,
  title text not null,
  unique (season_id, level, grade, scope, region)
);

create table private.competitive_rewards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  season_id uuid not null references private.seasons(id),
  kind text not null check (kind in ('lambang', 'sertifikat')),
  subject text not null,
  tier text not null references private.league_tiers(id),
  title text not null,
  detail text,
  created_at timestamptz not null default now(),
  unique (user_id, season_id, kind, subject, tier)
);

do $$
declare t text;
begin
  foreach t in array array['regions', 'league_tiers', 'league_settings', 'league_subjects', 'seasons',
    'competitive_profiles', 'competitive_ratings', 'question_bank', 'tournaments', 'ranked_matches',
    'match_participants', 'matchmaking_queue', 'match_results', 'rating_transactions',
    'leaderboard_entries', 'regional_titles', 'competitive_rewards'] loop
    execute format('alter table private.%I enable row level security', t);
    execute format('revoke all on private.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------------------------
-- 4. Question bank (fictional, original items). Ranked answers are never returned to clients.
-- ---------------------------------------------------------------------------------------------
insert into private.question_bank (level, subject, grade_min, grade_max, difficulty, pool, prompt, options, correct, explanation) values
-- SD Matematika
('sd','matematika',1,6,1,'ranked','Berapa hasil 25 + 37?',array['52','62','72'],1,'25 + 37 = 62.'),
('sd','matematika',1,6,1,'ranked','Berapa hasil 9 × 6?',array['54','45','56'],0,'9 × 6 = 54.'),
('sd','matematika',1,6,2,'ranked','Berapa hasil 72 : 8?',array['8','9','7'],1,'8 × 9 = 72.'),
('sd','matematika',1,6,2,'ranked','Sebuah persegi bersisi 5 cm. Berapa kelilingnya?',array['20 cm','25 cm','10 cm'],0,'Keliling persegi = 4 × sisi = 20 cm.'),
('sd','matematika',1,6,2,'ranked','Bilangan manakah yang paling besar?',array['0,5','0,45','0,54'],2,'0,54 lebih besar dari 0,5 dan 0,45.'),
('sd','matematika',1,6,3,'ranked','Ani punya 3 kantong berisi 12 kelereng. Ia memberi adiknya 10 kelereng. Berapa sisa kelereng Ani?',array['26','36','22'],0,'3 × 12 = 36, lalu 36 − 10 = 26.'),
('sd','matematika',1,6,1,'practice','Berapa hasil 40 + 15?',array['55','45','65'],0,'40 + 15 = 55.'),
('sd','matematika',1,6,2,'practice','Berapa hasil 7 × 8?',array['54','56','64'],1,'7 × 8 = 56.'),
('sd','matematika',1,6,2,'practice','Setengah dari 30 adalah ...',array['10','20','15'],2,'30 : 2 = 15.'),
-- SD IPA
('sd','ipa',1,6,1,'ranked','Bagian tumbuhan yang menyerap air dari tanah adalah ...',array['Daun','Akar','Bunga'],1,'Akar menyerap air dan zat hara dari tanah.'),
('sd','ipa',1,6,1,'ranked','Hewan yang bernapas dengan insang adalah ...',array['Ikan','Kucing','Ayam'],0,'Ikan bernapas dengan insang.'),
('sd','ipa',1,6,2,'ranked','Air yang dipanaskan sampai mendidih akan berubah menjadi ...',array['Es','Uap air','Pasir'],1,'Air mendidih menguap menjadi uap air.'),
('sd','ipa',1,6,2,'ranked','Sumber cahaya utama bagi bumi adalah ...',array['Bulan','Lampu','Matahari'],2,'Matahari adalah sumber cahaya dan panas utama bumi.'),
('sd','ipa',1,6,2,'ranked','Tumbuhan membuat makanannya sendiri melalui proses ...',array['Fotosintesis','Penguapan','Pembekuan'],0,'Fotosintesis memakai sinar matahari, air, dan karbon dioksida.'),
('sd','ipa',1,6,3,'ranked','Magnet dapat menarik benda yang terbuat dari ...',array['Kayu','Plastik','Besi'],2,'Magnet menarik benda dari besi atau baja.'),
('sd','ipa',1,6,1,'practice','Hewan pemakan tumbuhan disebut ...',array['Karnivora','Herbivora','Omnivora'],1,'Herbivora memakan tumbuhan.'),
('sd','ipa',1,6,2,'practice','Es batu yang dibiarkan di luar kulkas akan ...',array['Mencair','Membeku','Menguap langsung'],0,'Es menyerap panas lalu mencair menjadi air.'),
('sd','ipa',1,6,2,'practice','Alat indra untuk mencium bau adalah ...',array['Telinga','Lidah','Hidung'],2,'Hidung adalah indra penciuman.'),
-- SD Bahasa Indonesia
('sd','bahasa',1,6,1,'ranked','Lawan kata "rajin" adalah ...',array['Pandai','Malas','Cepat'],1,'Lawan kata rajin adalah malas.'),
('sd','bahasa',1,6,1,'ranked','Kata yang ditulis dengan benar adalah ...',array['Sekolah','Sekola','Sekollah'],0,'Penulisan yang benar: sekolah.'),
('sd','bahasa',1,6,2,'ranked','Persamaan kata "gembira" adalah ...',array['Sedih','Marah','Senang'],2,'Gembira bersinonim dengan senang.'),
('sd','bahasa',1,6,2,'ranked','Tanda baca yang tepat di akhir kalimat tanya adalah ...',array['Tanda titik','Tanda tanya','Tanda seru'],1,'Kalimat tanya diakhiri tanda tanya (?).'),
('sd','bahasa',1,6,2,'ranked','"Adik minum susu." Kata kerja dalam kalimat itu adalah ...',array['Minum','Adik','Susu'],0,'Minum menunjukkan perbuatan, jadi kata kerja.'),
('sd','bahasa',1,6,3,'ranked','Huruf kapital dipakai pada awal ...',array['Setiap kata','Kalimat','Kata kerja'],1,'Huruf kapital dipakai di awal kalimat dan nama.'),
('sd','bahasa',1,6,1,'practice','Lawan kata "tinggi" adalah ...',array['Rendah','Besar','Jauh'],0,'Lawan kata tinggi adalah rendah.'),
('sd','bahasa',1,6,2,'practice','Persamaan kata "pandai" adalah ...',array['Bodoh','Pintar','Lambat'],1,'Pandai bersinonim dengan pintar.'),
('sd','bahasa',1,6,2,'practice','Kalimat perintah biasanya diakhiri tanda ...',array['Koma','Tanya','Seru'],2,'Kalimat perintah sering diakhiri tanda seru (!).'),
-- SMP Matematika
('smp','matematika',7,9,1,'ranked','Hasil dari −8 + 15 adalah ...',array['7','−7','23'],0,'−8 + 15 = 7.'),
('smp','matematika',7,9,2,'ranked','Jika 3x + 5 = 20, nilai x adalah ...',array['3','5','15'],1,'3x = 15, jadi x = 5.'),
('smp','matematika',7,9,2,'ranked','Bentuk sederhana dari 18/24 adalah ...',array['2/3','3/4','4/5'],1,'18/24 dibagi 6 menjadi 3/4.'),
('smp','matematika',7,9,2,'ranked','Hasil dari 2³ × 2² adalah ...',array['32','64','10'],0,'2³ × 2² = 2⁵ = 32.'),
('smp','matematika',7,9,3,'ranked','Sisi miring segitiga siku-siku dengan sisi tegak 6 cm dan 8 cm adalah ...',array['12 cm','14 cm','10 cm'],2,'√(36 + 64) = √100 = 10 cm.'),
('smp','matematika',7,9,3,'ranked','Gradien garis y = 4x − 3 adalah ...',array['4','−3','3'],0,'Pada y = mx + c, gradiennya m = 4.'),
('smp','matematika',7,9,1,'practice','Hasil dari −5 − 3 adalah ...',array['−2','−8','8'],1,'−5 − 3 = −8.'),
('smp','matematika',7,9,2,'practice','Jika 2x − 4 = 10, nilai x adalah ...',array['7','3','6'],0,'2x = 14, jadi x = 7.'),
('smp','matematika',7,9,2,'practice','Luas lingkaran berjari-jari 7 cm (π = 22/7) adalah ...',array['44 cm²','154 cm²','144 cm²'],1,'22/7 × 7 × 7 = 154 cm².'),
-- SMP IPA
('smp','ipa',7,9,1,'ranked','Satuan gaya dalam SI adalah ...',array['Joule','Newton','Watt'],1,'Gaya diukur dalam newton (N).'),
('smp','ipa',7,9,2,'ranked','Organel sel yang menjadi tempat fotosintesis adalah ...',array['Kloroplas','Mitokondria','Ribosom'],0,'Kloroplas mengandung klorofil untuk fotosintesis.'),
('smp','ipa',7,9,2,'ranked','Perubahan wujud dari gas menjadi cair disebut ...',array['Menguap','Membeku','Mengembun'],2,'Gas menjadi cair disebut mengembun.'),
('smp','ipa',7,9,2,'ranked','Larutan dengan pH kurang dari 7 bersifat ...',array['Asam','Basa','Netral'],0,'pH di bawah 7 menunjukkan asam.'),
('smp','ipa',7,9,3,'ranked','Sebuah benda bergerak 100 m dalam 20 s. Kelajuannya adalah ...',array['2.000 m/s','5 m/s','0,2 m/s'],1,'v = s/t = 100/20 = 5 m/s.'),
('smp','ipa',7,9,3,'ranked','Pembuluh darah yang membawa darah dari jantung ke seluruh tubuh adalah ...',array['Vena','Kapiler','Arteri'],2,'Arteri membawa darah keluar dari jantung.'),
('smp','ipa',7,9,1,'practice','Alat untuk mengukur suhu adalah ...',array['Termometer','Barometer','Neraca'],0,'Termometer mengukur suhu.'),
('smp','ipa',7,9,2,'practice','Lambang kimia untuk air adalah ...',array['CO₂','H₂O','O₂'],1,'Air tersusun dari dua atom H dan satu atom O.'),
('smp','ipa',7,9,2,'practice','Planet terbesar di tata surya adalah ...',array['Saturnus','Bumi','Jupiter'],2,'Jupiter adalah planet terbesar.'),
-- SMP Bahasa Indonesia
('smp','bahasa',7,9,1,'ranked','Teks yang bertujuan menggambarkan objek secara rinci disebut teks ...',array['Deskripsi','Prosedur','Eksposisi'],0,'Teks deskripsi melukiskan objek secara rinci.'),
('smp','bahasa',7,9,2,'ranked','Kalimat yang menggunakan kata baku adalah ...',array['Saya mau nanya.','Ia membeli obat di apotek.','Dia ngomong pelan.'],1,'Kata baku: membeli, obat, apotek.'),
('smp','bahasa',7,9,2,'ranked','Majas yang membandingkan dengan kata "seperti" disebut ...',array['Personifikasi','Hiperbola','Simile'],2,'Simile memakai kata pembanding seperti, bagai, laksana.'),
('smp','bahasa',7,9,2,'ranked','Bagian akhir teks eksposisi yang menegaskan pendapat disebut ...',array['Penegasan ulang','Orientasi','Komplikasi'],0,'Teks eksposisi diakhiri penegasan ulang.'),
('smp','bahasa',7,9,3,'ranked','"Angin berbisik di telingaku." Kalimat ini mengandung majas ...',array['Simile','Personifikasi','Litotes'],1,'Angin diberi sifat manusia (berbisik).'),
('smp','bahasa',7,9,3,'ranked','Kata "dikembalikan" terdiri atas imbuhan ...',array['me-kan','ber-an','di-kan'],2,'Di-kan + kembali = dikembalikan.'),
('smp','bahasa',7,9,1,'practice','Teks yang berisi langkah-langkah melakukan sesuatu disebut teks ...',array['Prosedur','Narasi','Puisi'],0,'Teks prosedur berisi langkah-langkah.'),
('smp','bahasa',7,9,2,'practice','Kata baku yang benar adalah ...',array['Resiko','Risiko','Rezeki'],1,'Bentuk baku: risiko. (Rezeki juga baku, tetapi bukan pasangan pilihan ini.)'),
('smp','bahasa',7,9,2,'practice','"Suaranya menggelegar membelah langit." Majas dalam kalimat ini adalah ...',array['Simile','Litotes','Hiperbola'],2,'Hiperbola melebih-lebihkan.'),
-- SMA Matematika
('sma','matematika',10,12,1,'ranked','Nilai dari ²log 32 adalah ...',array['4','5','6'],1,'2⁵ = 32, jadi ²log 32 = 5.'),
('sma','matematika',10,12,2,'ranked','Akar-akar x² − 5x + 6 = 0 adalah ...',array['2 dan 3','−2 dan −3','1 dan 6'],0,'(x − 2)(x − 3) = 0.'),
('sma','matematika',10,12,2,'ranked','Turunan pertama f(x) = 3x² adalah ...',array['3x','6x','6x²'],1,'f''(x) = 2 × 3x = 6x.'),
('sma','matematika',10,12,2,'ranked','Nilai sin 30° adalah ...',array['1','√3/2','1/2'],2,'sin 30° = 1/2.'),
('sma','matematika',10,12,3,'ranked','Suku ke-10 barisan aritmetika 3, 7, 11, ... adalah ...',array['39','43','40'],0,'U₁₀ = 3 + 9 × 4 = 39.'),
('sma','matematika',10,12,3,'ranked','Banyak cara memilih 2 orang dari 5 orang adalah ...',array['20','10','25'],1,'C(5,2) = 10.'),
('sma','matematika',10,12,1,'practice','Nilai dari ³log 27 adalah ...',array['3','9','2'],0,'3³ = 27.'),
('sma','matematika',10,12,2,'practice','Nilai cos 60° adalah ...',array['√3/2','1/2','0'],1,'cos 60° = 1/2.'),
('sma','matematika',10,12,2,'practice','Turunan pertama f(x) = x³ adalah ...',array['x²','3x','3x²'],2,'f''(x) = 3x².'),
-- SMA Sains
('sma','ipa',10,12,1,'ranked','Satuan energi dalam SI adalah ...',array['Joule','Newton','Pascal'],0,'Energi diukur dalam joule (J).'),
('sma','ipa',10,12,2,'ranked','Sebuah benda bermassa 2 kg dipercepat 3 m/s². Gaya yang bekerja adalah ...',array['5 N','1,5 N','6 N'],2,'F = m × a = 6 N.'),
('sma','ipa',10,12,2,'ranked','Molekul pembawa informasi genetik adalah ...',array['ATP','DNA','Glukosa'],1,'DNA menyimpan informasi genetik.'),
('sma','ipa',10,12,2,'ranked','Ikatan antara atom Na dan Cl pada NaCl adalah ikatan ...',array['Ion','Kovalen','Logam'],0,'Na melepas elektron ke Cl sehingga terbentuk ikatan ion.'),
('sma','ipa',10,12,3,'ranked','Hukum Ohm menyatakan V = I × R. Jika I = 2 A dan R = 5 Ω, maka V = ...',array['2,5 V','7 V','10 V'],2,'V = 2 × 5 = 10 volt.'),
('sma','ipa',10,12,3,'ranked','Proses pembelahan sel yang menghasilkan sel kelamin adalah ...',array['Mitosis','Meiosis','Fotosintesis'],1,'Meiosis menghasilkan gamet.'),
('sma','ipa',10,12,1,'practice','Kecepatan cahaya di ruang hampa kira-kira ...',array['3 × 10⁸ m/s','3 × 10⁵ m/s','340 m/s'],0,'Sekitar 300.000 km/s.'),
('sma','ipa',10,12,2,'practice','Gas yang dihasilkan tumbuhan saat fotosintesis adalah ...',array['Karbon dioksida','Oksigen','Nitrogen'],1,'Fotosintesis melepaskan oksigen.'),
('sma','ipa',10,12,2,'practice','Nomor atom menunjukkan jumlah ...',array['Neutron','Elektron dan neutron','Proton'],2,'Nomor atom = jumlah proton.'),
-- SMA Bahasa Indonesia
('sma','bahasa',10,12,1,'ranked','Teks yang berisi pendapat disertai argumen dan bukti disebut teks ...',array['Eksposisi','Anekdot','Hikayat'],0,'Teks eksposisi memaparkan pendapat dengan argumen.'),
('sma','bahasa',10,12,2,'ranked','Kalimat efektif di bawah ini adalah ...',array['Para siswa-siswa berbaris.','Para siswa berbaris.','Para siswa-siswi pada berbaris.'],1,'"Para" sudah jamak, jadi kata tidak perlu diulang.'),
('sma','bahasa',10,12,2,'ranked','Teks anekdot biasanya bertujuan ...',array['Melaporkan hasil penelitian','Menjelaskan proses alam','Menyindir secara lucu'],2,'Anekdot berisi cerita lucu yang menyindir.'),
('sma','bahasa',10,12,2,'ranked','Bagian awal teks laporan hasil observasi disebut ...',array['Pernyataan umum','Koda','Reorientasi'],0,'Laporan observasi diawali pernyataan umum (klasifikasi).'),
('sma','bahasa',10,12,3,'ranked','Kata serapan yang ditulis dengan benar adalah ...',array['Analisa','Analisis','Analysis'],1,'Bentuk baku: analisis.'),
('sma','bahasa',10,12,3,'ranked','Konjungsi yang menyatakan hubungan sebab adalah ...',array['Meskipun','Sehingga','Karena'],2,'"Karena" menyatakan sebab; "sehingga" menyatakan akibat.'),
('sma','bahasa',10,12,1,'practice','Hikayat termasuk jenis ...',array['Prosa lama','Puisi baru','Teks berita'],0,'Hikayat adalah prosa lama.'),
('sma','bahasa',10,12,2,'practice','Kata baku yang benar adalah ...',array['Praktek','Praktik','Prakteg'],1,'Bentuk baku: praktik.'),
('sma','bahasa',10,12,2,'practice','Konjungsi yang menyatakan akibat adalah ...',array['Karena','Walaupun','Sehingga'],2,'"Sehingga" menyatakan akibat.');

-- ---------------------------------------------------------------------------------------------
-- 5. Helpers (never callable by clients)
-- ---------------------------------------------------------------------------------------------
create or replace function private.league_setting(p_key text) returns numeric
language sql stable security definer set search_path = '' as $$
  select value from private.league_settings where key = p_key
$$;

create or replace function private.league_active_season() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from private.seasons where status = 'active'
$$;

-- Trusted level, grade and region of a student. Null fields mean "not available".
create or replace function private.league_identity(p_user uuid)
returns table (level text, grade smallint, city text, province text)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_member private.student_memberships;
  v_grade integer;
  v_city text;
begin
  if p_user is null then return; end if;
  if exists (select 1 from private.student_memberships sm where sm.account_id = p_user) then
    if coalesce(private.account_status(p_user) ->> 'state', '') <> 'active' then return; end if;
    select * into v_member from private.active_memberships(p_user) limit 1;
    select substring(c.name from '^[0-9]+')::integer into v_grade from private.school_classes c where c.id = v_member.class_id;
    select s.region_code into v_city from private.schools s where s.id = v_member.school_id;
    if v_grade is null or v_grade not between 1 and 12 then return; end if;
    return query select v_member.level, v_grade::smallint, v_city,
      (select r.province_code from private.regions r where r.code = v_city);
    return;
  end if;
  select p.grade into v_grade from private.student_profiles p
    join private.memberships m on m.user_id = p.user_id and m.role = 'student' where p.user_id = p_user;
  if v_grade is null then return; end if;
  select i.region_code into v_city from private.institution_affiliations a
    join private.institutions i on i.id = a.institution_id
    where a.user_id = p_user and i.region_code is not null limit 1;
  return query select case when v_grade <= 6 then 'sd' when v_grade <= 9 then 'smp' else 'sma' end,
    v_grade::smallint, v_city, (select r.province_code from private.regions r where r.code = v_city);
end $$;

-- Caller must be a student (demo mode rules apply) with a trusted level and grade.
create or replace function private.league_require() returns table (user_id uuid, level text, grade smallint, city text, province text)
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := private.require_role('student');
begin
  return query select v_uid, i.level, i.grade, i.city, i.province from private.league_identity(v_uid) i;
  if not found then raise exception 'Not authorized' using errcode = '42501'; end if;
end $$;

create or replace function private.league_require_player() returns table (user_id uuid, level text, grade smallint, city text, province text)
language plpgsql stable security definer set search_path = '' as $$
begin
  return query select r.* from private.league_require() r
    where exists (select 1 from private.competitive_profiles p where p.user_id = r.user_id and p.opted_in);
  if not found then raise exception 'League participation required' using errcode = '42501'; end if;
end $$;

-- Rating row for the active season, created at the starting rating on first use.
create or replace function private.league_rating(p_user uuid, p_season uuid, p_subject text, p_level text, p_grade smallint)
returns private.competitive_ratings
language plpgsql security definer set search_path = '' as $$
declare v private.competitive_ratings;
begin
  insert into private.competitive_ratings (user_id, season_id, subject, level, grade, cr, tier)
  values (p_user, p_season, p_subject, p_level, p_grade, private.league_setting('start_cr')::integer, 'kota')
  on conflict do nothing;
  select * into v from private.competitive_ratings r
    where r.user_id = p_user and r.season_id = p_season and r.subject = p_subject for update;
  return v;
end $$;

create or replace function private.league_pseudonym() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  a text[] := array['Biru', 'Cerah', 'Ceria', 'Gesit', 'Hijau', 'Jingga', 'Lincah', 'Pintar', 'Riang', 'Teliti', 'Tenang', 'Ungu'];
  b text[] := array['Rubah', 'Elang', 'Kucing', 'Panda', 'Penyu', 'Rusa', 'Koala', 'Paus', 'Lumba', 'Merak', 'Kancil', 'Bangau'];
  v text;
begin
  for i in 1..50 loop
    v := b[1 + floor(random() * cardinality(b))::int] || ' ' || a[1 + floor(random() * cardinality(a))::int] || ' ' || lpad(floor(random() * 100)::int::text, 2, '0');
    if not exists (select 1 from private.competitive_profiles p where p.pseudonym = v) then return v; end if;
  end loop;
  raise exception 'Pseudonym space exhausted' using errcode = '23505';
end $$;

-- Recompute every board (national, province, city) for one season/level/grade/subject and the
-- derived overall board. Movement is kept in prev_rank. Tie-break: CR, accuracy, wins, pseudonym.
create or replace function private.league_refresh_boards(p_season uuid, p_level text, p_grade smallint, p_subject text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  create temporary table if not exists league_board_tmp (
    subject text, scope text, region text, user_id uuid, rank integer, cr integer, tier text
  ) on commit drop;
  delete from pg_temp.league_board_tmp;

  with players as (
    select r.user_id, r.subject, r.cr, r.tier, r.wins,
           case when r.answered > 0 then r.correct::numeric / r.answered else 0 end as acc,
           p.pseudonym, i.city, i.province
    from private.competitive_ratings r
    join private.competitive_profiles p on p.user_id = r.user_id and p.opted_in and p.public_ranking
    cross join lateral private.league_identity(r.user_id) i
    where r.season_id = p_season and r.level = p_level and r.grade = p_grade and r.matches > 0
      and r.subject = p_subject and i.level = p_level and i.grade = p_grade
    union all
    select r.user_id, 'semua', round(avg(r.cr))::integer,
           (select t.id from private.league_tiers t where t.min_cr <= round(avg(r.cr)) order by t.min_cr desc limit 1),
           sum(r.wins)::integer,
           case when sum(r.answered) > 0 then sum(r.correct)::numeric / sum(r.answered) else 0 end,
           min(p.pseudonym), min(i.city), min(i.province)
    from private.competitive_ratings r
    join private.competitive_profiles p on p.user_id = r.user_id and p.opted_in and p.public_ranking
    cross join lateral private.league_identity(r.user_id) i
    where r.season_id = p_season and r.level = p_level and r.grade = p_grade and r.matches > 0
      and i.level = p_level and i.grade = p_grade
    group by r.user_id
  ), scoped as (
    select subject, 'nasional' as scope, 'ID' as region, user_id, cr, tier, wins, acc, pseudonym from players
    union all select subject, 'provinsi', province, user_id, cr, tier, wins, acc, pseudonym from players where province is not null
    union all select subject, 'kota', city, user_id, cr, tier, wins, acc, pseudonym from players where city is not null
  )
  insert into pg_temp.league_board_tmp
  select subject, scope, region, user_id,
         row_number() over (partition by subject, scope, region order by cr desc, acc desc, wins desc, pseudonym asc)::integer,
         cr, tier
  from scoped where subject in (p_subject, 'semua');

  delete from private.leaderboard_entries e
  where e.season_id = p_season and e.level = p_level and e.grade = p_grade and e.subject in (p_subject, 'semua')
    and not exists (select 1 from pg_temp.league_board_tmp t where t.subject = e.subject and t.scope = e.scope
                    and t.region = e.region and t.user_id = e.user_id);

  insert into private.leaderboard_entries as e (season_id, level, grade, subject, scope, region, user_id, rank, prev_rank, cr, tier, updated_at)
  select p_season, p_level, p_grade, t.subject, t.scope, t.region, t.user_id, t.rank, null, t.cr, t.tier, now()
  from pg_temp.league_board_tmp t
  on conflict (season_id, level, grade, subject, scope, region, user_id) do update
    set prev_rank = case when e.rank <> excluded.rank or e.cr <> excluded.cr then e.rank else e.prev_rank end,
        rank = excluded.rank, cr = excluded.cr, tier = excluded.tier,
        updated_at = case when e.rank <> excluded.rank or e.cr <> excluded.cr then now() else e.updated_at end;

  -- Best national rank per subject this season (historical best rank).
  update private.competitive_ratings r set best_rank = least(coalesce(r.best_rank, t.rank), t.rank)
  from pg_temp.league_board_tmp t
  where t.scope = 'nasional' and t.subject = r.subject and t.user_id = r.user_id and r.season_id = p_season;
end $$;

-- Applies one result to a rating row using the tier configuration in force before the match.
create or replace function private.league_apply(p_match private.ranked_matches, p_user uuid, p_outcome text, p_correct integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v private.competitive_ratings;
  t private.league_tiers;
  nxt private.league_tiers;
  v_delta integer;
  v_cr integer;
  v_tier text;
  v_tm integer;
  v_acc numeric;
begin
  v := private.league_rating(p_user, p_match.season_id, p_match.subject, p_match.level, p_match.grade);
  select * into t from private.league_tiers where id = v.tier;
  v_delta := case p_outcome when 'menang' then t.win_delta when 'kalah' then t.loss_delta else t.draw_delta end;
  v_cr := greatest(private.league_setting('min_cr')::integer, v.cr + v_delta);
  v_tier := v.tier;
  v_tm := v.tier_matches + 1;
  v_acc := (v.correct + p_correct)::numeric / nullif(v.answered + cardinality(p_match.question_ids), 0);

  select * into nxt from private.league_tiers where ordinal = t.ordinal - 1;
  if found and v_cr >= nxt.min_cr and v_tm >= t.promote_min_matches and coalesce(v_acc, 0) >= t.promote_min_accuracy then
    v_tier := nxt.id; v_tm := 0;
    insert into private.competitive_rewards (user_id, season_id, kind, subject, tier, title)
    values (p_user, p_match.season_id, 'lambang', p_match.subject, nxt.id, 'Lambang ' || nxt.name)
    on conflict do nothing;
  elsif t.min_cr > 0 and v_cr < t.min_cr - t.demote_buffer then
    select id into v_tier from private.league_tiers where ordinal = t.ordinal + 1;
    v_tm := 0;
  end if;

  update private.competitive_ratings r set
    cr = v_cr, tier = v_tier, tier_matches = v_tm, matches = r.matches + 1,
    wins = r.wins + (p_outcome = 'menang')::int, losses = r.losses + (p_outcome = 'kalah')::int,
    draws = r.draws + (p_outcome = 'seri')::int,
    correct = r.correct + p_correct, answered = r.answered + cardinality(p_match.question_ids), updated_at = now()
  where r.user_id = p_user and r.season_id = p_match.season_id and r.subject = p_match.subject;

  insert into private.match_results (match_id, user_id, outcome, correct, cr_before, cr_after, tier_before, tier_after)
  values (p_match.id, p_user, p_outcome, p_correct, v.cr, v_cr, v.tier, v_tier);
  insert into private.rating_transactions (user_id, season_id, subject, match_id, kind, delta, cr_after)
  values (p_user, p_match.season_id, p_match.subject, p_match.id, 'match', v_cr - v.cr, v_cr);
end $$;

-- Idempotent settlement. Duel: more correct answers wins, equal is a draw. Arena/Cup: above the
-- group average wins, equal draws, below loses. Accuracy only; speed never decides.
create or replace function private.league_settle(p_match uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  m private.ranked_matches;
  v_n integer;
  v_avg numeric;
  p record;
begin
  select * into m from private.ranked_matches where id = p_match for update;
  if not found or m.status <> 'open' then return false; end if;
  select count(*) into v_n from private.match_participants where match_id = p_match and submitted_at is not null;
  if v_n < m.capacity and m.expires_at > now() then return false; end if;
  if v_n < 2 then
    update private.ranked_matches set status = 'cancelled', settled_at = now() where id = p_match;
    delete from private.matchmaking_queue where match_id = p_match;
    return true;
  end if;
  select avg(correct) into v_avg from private.match_participants where match_id = p_match and submitted_at is not null;
  for p in select * from private.match_participants where match_id = p_match and submitted_at is not null order by user_id loop
    perform private.league_apply(m, p.user_id,
      case when p.correct > v_avg then 'menang' when p.correct < v_avg then 'kalah' else 'seri' end, p.correct);
  end loop;
  update private.ranked_matches set status = 'settled', settled_at = now() where id = p_match;
  delete from private.matchmaking_queue where match_id = p_match;
  perform private.league_refresh_boards(m.season_id, m.level, m.grade, m.subject);
  perform private.audit('league_match_settled', 'match', p_match, jsonb_build_object('players', v_n));
  return true;
end $$;

-- Settles or cancels the caller's expired open matches (no background job needed).
create or replace function private.league_sweep(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  for v in select m.id from private.ranked_matches m join private.match_participants mp on mp.match_id = m.id
           where mp.user_id = p_user and m.status = 'open' and m.expires_at <= now() loop
    perform private.league_settle(v);
  end loop;
end $$;

-- ---------------------------------------------------------------------------------------------
-- 6. Player functions
-- ---------------------------------------------------------------------------------------------
create or replace function public.league_me() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me record;
  v_season uuid := private.league_active_season();
  v_profile private.competitive_profiles;
begin
  select * into me from private.league_require();
  perform private.league_sweep(me.user_id);
  select * into v_profile from private.competitive_profiles where user_id = me.user_id;
  return jsonb_build_object(
    'level', me.level, 'grade', me.grade,
    'city', (select name from private.regions where code = me.city),
    'province', (select name from private.regions where code = me.province),
    'joined', coalesce(v_profile.opted_in, false),
    'profile', case when v_profile.user_id is null then null else jsonb_build_object(
      'pseudonym', v_profile.pseudonym, 'avatar', v_profile.avatar, 'public', v_profile.public_ranking) end,
    'season', (select jsonb_build_object('id', s.id, 'name', s.name, 'starts_on', s.starts_on, 'ends_on', s.ends_on)
               from private.seasons s where s.id = v_season),
    'subjects', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', ls.id, 'name', ls.name,
        'cr', coalesce(r.cr, private.league_setting('start_cr')::integer), 'tier', coalesce(r.tier, 'kota'),
        'matches', coalesce(r.matches, 0), 'wins', coalesce(r.wins, 0), 'losses', coalesce(r.losses, 0),
        'draws', coalesce(r.draws, 0), 'tier_matches', coalesce(r.tier_matches, 0),
        'accuracy', case when coalesce(r.answered, 0) > 0 then round(r.correct::numeric / r.answered, 3) else null end,
        'best_rank', r.best_rank) order by ls.id), '[]'::jsonb)
      from private.league_subjects ls
      left join private.competitive_ratings r on r.user_id = me.user_id and r.season_id = v_season and r.subject = ls.id
      where ls.level = me.level),
    'tiers', (select jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'ordinal', t.ordinal, 'min_cr', t.min_cr,
        'win', t.win_delta, 'loss', t.loss_delta, 'draw', t.draw_delta, 'promote_min_matches', t.promote_min_matches,
        'promote_min_accuracy', t.promote_min_accuracy, 'demote_buffer', t.demote_buffer) order by t.ordinal desc)
      from private.league_tiers t),
    'today', (select count(*) from private.match_participants mp
              where mp.user_id = me.user_id and (mp.joined_at at time zone 'Asia/Jakarta')::date = (now() at time zone 'Asia/Jakarta')::date),
    'daily_limit', private.league_setting('daily_match_limit')::integer,
    'waiting', (select coalesce(jsonb_agg(jsonb_build_object('match', m.id, 'subject', m.subject, 'mode', m.mode,
        'expires_at', m.expires_at, 'submitted', mp.submitted_at is not null) order by m.created_at desc), '[]'::jsonb)
      from private.ranked_matches m join private.match_participants mp on mp.match_id = m.id and mp.user_id = me.user_id
      where m.status = 'open'),
    'cup', (select jsonb_build_object('id', t.id, 'name', t.name, 'starts_at', t.starts_at, 'ends_at', t.ends_at,
        'live', now() between t.starts_at and t.ends_at)
      from private.tournaments t where t.level = me.level and t.ends_at > now() order by t.starts_at limit 1)
  );
end $$;

create or replace function public.league_join(p_avatar text, p_public boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me record; v_season uuid := private.league_active_season(); s record;
begin
  select * into me from private.league_require();
  if p_avatar is null or p_avatar not in ('rubah', 'burung', 'kucing', 'panda', 'penyu', 'rusa', 'koala', 'paus') then
    raise exception 'Invalid avatar' using errcode = '22023';
  end if;
  insert into private.competitive_profiles (user_id, pseudonym, avatar, opted_in, public_ranking)
  values (me.user_id, private.league_pseudonym(), p_avatar, true, coalesce(p_public, false))
  on conflict (user_id) do update set opted_in = true, avatar = excluded.avatar,
    public_ranking = excluded.public_ranking, updated_at = now();
  for s in select ls.id as subject from private.league_subjects ls where ls.level = me.level loop
    perform private.league_refresh_boards(v_season, me.level, me.grade, s.subject);
  end loop;
  perform private.audit('league_joined', 'account', me.user_id, jsonb_build_object('public', coalesce(p_public, false)));
  return public.league_me();
end $$;

create or replace function public.league_update_profile(p_avatar text, p_public boolean, p_new_name boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare me record; v_season uuid := private.league_active_season(); s record;
begin
  select * into me from private.league_require_player();
  if p_avatar is not null and p_avatar not in ('rubah', 'burung', 'kucing', 'panda', 'penyu', 'rusa', 'koala', 'paus') then
    raise exception 'Invalid avatar' using errcode = '22023';
  end if;
  update private.competitive_profiles set
    avatar = coalesce(p_avatar, avatar), public_ranking = coalesce(p_public, public_ranking),
    pseudonym = case when coalesce(p_new_name, false) then private.league_pseudonym() else pseudonym end,
    updated_at = now()
  where user_id = me.user_id;
  for s in select ls.id as subject from private.league_subjects ls where ls.level = me.level loop
    perform private.league_refresh_boards(v_season, me.level, me.grade, s.subject);
  end loop;
end $$;

-- Leaving hides the player from every board and cancels matches nobody else joined.
-- Ratings and history are kept for the player and restored on rejoin.
create or replace function public.league_leave() returns void
language plpgsql security definer set search_path = '' as $$
declare me record; v_season uuid := private.league_active_season(); s record;
begin
  select * into me from private.league_require();
  update private.competitive_profiles set opted_in = false, public_ranking = false, updated_at = now() where user_id = me.user_id;
  update private.ranked_matches m set status = 'cancelled', settled_at = now()
  where m.status = 'open' and m.created_by = me.user_id
    and not exists (select 1 from private.match_participants mp where mp.match_id = m.id and mp.user_id <> me.user_id);
  delete from private.matchmaking_queue where user_id = me.user_id;
  for s in select ls.id as subject from private.league_subjects ls where ls.level = me.level loop
    perform private.league_refresh_boards(v_season, me.level, me.grade, s.subject);
  end loop;
  perform private.audit('league_left', 'account', me.user_id, '{}'::jsonb);
end $$;

-- Matchmaking. Joins the oldest compatible open match (same season, level, grade, subject, mode,
-- tier, CR within the window, not full, not already joined), otherwise opens a new one.
create or replace function public.league_find_match(p_subject text, p_mode text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me record;
  v_season uuid := private.league_active_season();
  v_rating private.competitive_ratings;
  v_match uuid;
  v_cup uuid;
  v_capacity integer;
  v_questions uuid[];
begin
  select * into me from private.league_require_player();
  perform private.league_sweep(me.user_id);
  if v_season is null then raise exception 'No active season' using errcode = '22023'; end if;
  if p_mode not in ('duel', 'arena', 'piala')
     or not exists (select 1 from private.league_subjects where level = me.level and id = p_subject) then
    raise exception 'Invalid match request' using errcode = '22023';
  end if;
  -- An unfinished run of the same kind is resumed instead of starting another one.
  select m.id into v_match from private.ranked_matches m join private.match_participants mp on mp.match_id = m.id
  where mp.user_id = me.user_id and mp.submitted_at is null and m.status = 'open' and m.subject = p_subject and m.mode = p_mode;
  if v_match is not null then return v_match; end if;
  if (select count(*) from private.match_participants mp where mp.user_id = me.user_id
      and (mp.joined_at at time zone 'Asia/Jakarta')::date = (now() at time zone 'Asia/Jakarta')::date)
     >= private.league_setting('daily_match_limit') then
    raise exception 'Daily limit reached' using errcode = '22023';
  end if;
  if p_mode = 'piala' then
    select id into v_cup from private.tournaments t where t.level = me.level and now() between t.starts_at and t.ends_at;
    if v_cup is null then raise exception 'No cup running' using errcode = '22023'; end if;
  end if;

  v_rating := private.league_rating(me.user_id, v_season, p_subject, me.level, me.grade);
  perform pg_advisory_xact_lock(hashtext('league:' || v_season || me.level || me.grade || p_subject || p_mode));

  select m.id into v_match from private.ranked_matches m
  where m.status = 'open' and m.season_id = v_season and m.level = me.level and m.grade = me.grade
    and m.subject = p_subject and m.mode = p_mode and m.tier = v_rating.tier and m.expires_at > now()
    and m.tournament_id is not distinct from v_cup
    and not exists (select 1 from private.match_participants mp where mp.match_id = m.id and mp.user_id = me.user_id)
    and (select count(*) from private.match_participants mp where mp.match_id = m.id) < m.capacity
    and abs((select mp.cr_at_join from private.match_participants mp where mp.match_id = m.id and mp.user_id = m.created_by)
            - v_rating.cr) <= private.league_setting('cr_window')
  order by m.created_at limit 1;

  if v_match is null then
    v_capacity := case p_mode when 'duel' then 2 else private.league_setting('arena_size')::integer end;
    select array_agg(id) into v_questions from (
      select q.id from private.question_bank q
      where q.level = me.level and q.subject = p_subject and q.pool = 'ranked' and me.grade between q.grade_min and q.grade_max
      order by random() limit private.league_setting('questions_per_match')::integer) x;
    if coalesce(cardinality(v_questions), 0) < private.league_setting('questions_per_match') then
      raise exception 'Question bank too small' using errcode = '22023';
    end if;
    insert into private.ranked_matches (season_id, tournament_id, mode, subject, level, grade, tier, capacity, question_ids, created_by, expires_at)
    values (v_season, v_cup, p_mode, p_subject, me.level, me.grade, v_rating.tier, v_capacity, v_questions, me.user_id,
            now() + make_interval(mins => private.league_setting('match_wait_minutes')::integer))
    returning id into v_match;
  end if;
  insert into private.match_participants (match_id, user_id, cr_at_join) values (v_match, me.user_id, v_rating.cr);
  return v_match;
end $$;

-- Match view for a participant. Never includes correct answers of ranked questions.
create or replace function public.league_match(p_match uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me record;
  m private.ranked_matches;
  mine private.match_participants;
begin
  select * into me from private.league_require();
  select * into mine from private.match_participants where match_id = p_match and user_id = me.user_id;
  if not found then raise exception 'Not authorized' using errcode = '42501'; end if;
  perform private.league_settle(p_match);
  select * into m from private.ranked_matches where id = p_match;
  return jsonb_build_object(
    'id', m.id, 'mode', m.mode, 'subject', m.subject,
    'subject_name', (select name from private.league_subjects where level = m.level and id = m.subject),
    'status', m.status, 'tier', m.tier, 'capacity', m.capacity, 'expires_at', m.expires_at, 'settled_at', m.settled_at,
    'tournament', (select name from private.tournaments where id = m.tournament_id),
    'submitted', mine.submitted_at is not null,
    'questions', (select jsonb_agg(jsonb_build_object('id', q.id, 'prompt', q.prompt, 'options', q.options) order by u.ord)
                  from unnest(m.question_ids) with ordinality u(id, ord) join private.question_bank q on q.id = u.id),
    'my_marks', case when mine.submitted_at is null then null else (
       select jsonb_agg(mine.answers[u.ord::int] = q.correct order by u.ord)
       from unnest(m.question_ids) with ordinality u(id, ord) join private.question_bank q on q.id = u.id) end,
    'players', (select jsonb_agg(jsonb_build_object(
        'me', mp.user_id = me.user_id,
        'pseudonym', p.pseudonym, 'avatar', p.avatar, 'submitted', mp.submitted_at is not null,
        'correct', case when m.status = 'settled' then mp.correct end,
        'outcome', r.outcome,
        'delta', case when mp.user_id = me.user_id then r.cr_after - r.cr_before end,
        'cr_after', case when mp.user_id = me.user_id then r.cr_after end,
        'tier_before', case when mp.user_id = me.user_id then r.tier_before end,
        'tier_after', case when mp.user_id = me.user_id then r.tier_after end) order by mp.joined_at)
      from private.match_participants mp
      join private.competitive_profiles p on p.user_id = mp.user_id
      left join private.match_results r on r.match_id = mp.match_id and r.user_id = mp.user_id
      where mp.match_id = m.id)
  );
end $$;

-- Answers are accepted once, only from a participant, only while the match is open.
create or replace function public.league_submit(p_match uuid, p_answers smallint[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me record;
  m private.ranked_matches;
  v_correct integer;
begin
  select * into me from private.league_require_player();
  select * into m from private.ranked_matches where id = p_match for update;
  if not found or not exists (select 1 from private.match_participants where match_id = p_match and user_id = me.user_id) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if m.status <> 'open' then raise exception 'Match closed' using errcode = '22023'; end if;
  if p_answers is null or array_ndims(p_answers) <> 1 or array_lower(p_answers, 1) <> 1
     or cardinality(p_answers) <> cardinality(m.question_ids)
     or exists (select 1 from unnest(p_answers) a(x) where x is null or x not between 0 and 2) then
    raise exception 'Invalid answers' using errcode = '22023';
  end if;
  select count(*)::integer into v_correct
  from unnest(m.question_ids) with ordinality u(id, ord) join private.question_bank q on q.id = u.id
  where p_answers[u.ord::int] = q.correct;
  update private.match_participants set answers = p_answers, correct = v_correct, submitted_at = now()
  where match_id = p_match and user_id = me.user_id and submitted_at is null;
  if not found then raise exception 'Already submitted' using errcode = '23505'; end if;
  insert into private.matchmaking_queue (user_id, match_id, season_id, subject, level, grade, mode, cr)
  select me.user_id, m.id, m.season_id, m.subject, m.level, m.grade, m.mode, mp.cr_at_join
  from private.match_participants mp where mp.match_id = m.id and mp.user_id = me.user_id
  on conflict do nothing;
  perform private.league_settle(p_match);
  return public.league_match(p_match);
end $$;

-- Leaderboard: top 100 plus the caller's own row. Only pseudonym, avatar, rating, tier, movement.
create or replace function public.league_board(p_scope text, p_subject text, p_grade smallint, p_season uuid, p_region text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  me record;
  v_season uuid := coalesce(p_season, private.league_active_season());
  v_grade smallint;
  v_region text;
begin
  select * into me from private.league_require();
  if p_scope not in ('kota', 'provinsi', 'nasional') or p_subject not in ('semua', 'matematika', 'ipa', 'bahasa') then
    raise exception 'Invalid board' using errcode = '22023';
  end if;
  v_grade := coalesce(p_grade, me.grade);
  -- Boards are per level: a student only sees grades of their own level.
  if not ((me.level = 'sd' and v_grade between 1 and 6) or (me.level = 'smp' and v_grade between 7 and 9)
          or (me.level = 'sma' and v_grade between 10 and 12)) then
    raise exception 'Invalid board' using errcode = '22023';
  end if;
  v_region := case p_scope when 'nasional' then 'ID'
    when 'provinsi' then coalesce(nullif(p_region, ''), me.province)
    else coalesce(nullif(p_region, ''), me.city) end;
  if p_scope <> 'nasional' and (v_region is null or not exists (
      select 1 from private.regions r where r.code = v_region and r.kind = p_scope)) then
    return jsonb_build_object('rows', '[]'::jsonb, 'me', null, 'region', null, 'updated_at', null, 'no_region', true);
  end if;
  return jsonb_build_object(
    'region', case when p_scope = 'nasional' then 'Indonesia' else (select name from private.regions where code = v_region) end,
    'grade', v_grade,
    'rows', (select coalesce(jsonb_agg(jsonb_build_object(
        'rank', e.rank, 'prev_rank', e.prev_rank, 'pseudonym', p.pseudonym, 'avatar', p.avatar,
        'cr', e.cr, 'tier', e.tier, 'me', e.user_id = me.user_id) order by e.rank), '[]'::jsonb)
      from private.leaderboard_entries e join private.competitive_profiles p on p.user_id = e.user_id
      where e.season_id = v_season and e.level = me.level and e.grade = v_grade and e.subject = p_subject
        and e.scope = p_scope and e.region = v_region and e.rank <= 100),
    'me', (select jsonb_build_object('rank', e.rank, 'prev_rank', e.prev_rank, 'cr', e.cr, 'tier', e.tier)
      from private.leaderboard_entries e
      where e.season_id = v_season and e.level = me.level and e.grade = v_grade and e.subject = p_subject
        and e.scope = p_scope and e.region = v_region and e.user_id = me.user_id),
    'total', (select count(*) from private.leaderboard_entries e
      where e.season_id = v_season and e.level = me.level and e.grade = v_grade and e.subject = p_subject
        and e.scope = p_scope and e.region = v_region),
    'updated_at', (select max(e.updated_at) from private.leaderboard_entries e
      where e.season_id = v_season and e.level = me.level and e.grade = v_grade and e.subject = p_subject
        and e.scope = p_scope and e.region = v_region),
    'title', (select t.title from private.regional_titles t join private.seasons s on s.id = t.season_id
      where t.level = me.level and t.grade = v_grade and t.scope = p_scope and t.region = v_region
      order by s.ends_on desc limit 1),
    'regions', (select coalesce(jsonb_agg(jsonb_build_object('code', r.code, 'name', r.name) order by r.name), '[]'::jsonb)
      from private.regions r where r.kind = p_scope)
  );
end $$;

create or replace function public.league_history(p_subject text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me record;
begin
  select * into me from private.league_require();
  return (select coalesce(jsonb_agg(jsonb_build_object(
      'at', t.created_at, 'subject', t.subject, 'kind', t.kind, 'delta', t.delta, 'cr_after', t.cr_after,
      'season', s.name, 'outcome', r.outcome, 'mode', m.mode, 'match', t.match_id,
      'tier_before', r.tier_before, 'tier_after', r.tier_after) order by t.id desc), '[]'::jsonb)
    from private.rating_transactions t
    join private.seasons s on s.id = t.season_id
    left join private.match_results r on r.match_id = t.match_id and r.user_id = t.user_id
    left join private.ranked_matches m on m.id = t.match_id
    where t.user_id = me.user_id and (p_subject is null or t.subject = p_subject));
end $$;

create or replace function public.league_seasons() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me record;
begin
  select * into me from private.league_require();
  return (select coalesce(jsonb_agg(jsonb_build_object(
      'id', s.id, 'name', s.name, 'starts_on', s.starts_on, 'ends_on', s.ends_on, 'status', s.status,
      'mine', (select jsonb_agg(jsonb_build_object('subject', r.subject, 'cr', r.cr, 'tier', r.tier,
                 'matches', r.matches, 'best_rank', r.best_rank) order by r.subject)
               from private.competitive_ratings r where r.user_id = me.user_id and r.season_id = s.id),
      'titles', (select jsonb_agg(t.title) from private.regional_titles t where t.user_id = me.user_id and t.season_id = s.id))
    order by s.starts_on desc), '[]'::jsonb)
    from private.seasons s);
end $$;

create or replace function public.league_tournaments() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me record;
begin
  select * into me from private.league_require();
  return (select coalesce(jsonb_agg(jsonb_build_object(
      'id', t.id, 'name', t.name, 'starts_at', t.starts_at, 'ends_at', t.ends_at,
      'state', case when now() < t.starts_at then 'akan' when now() > t.ends_at then 'selesai' else 'berlangsung' end,
      'standings', (select coalesce(jsonb_agg(x order by (x ->> 'points')::int desc, (x ->> 'correct')::int desc, x ->> 'pseudonym'), '[]'::jsonb) from (
          select jsonb_build_object('pseudonym', p.pseudonym, 'avatar', p.avatar, 'me', r.user_id = me.user_id,
            'points', sum(case r.outcome when 'menang' then 3 when 'seri' then 1 else 0 end),
            'correct', sum(r.correct)) x
          from private.match_results r join private.ranked_matches m on m.id = r.match_id
          join private.competitive_profiles p on p.user_id = r.user_id and p.opted_in and p.public_ranking
          where m.tournament_id = t.id and m.grade = me.grade
          group by r.user_id, p.pseudonym, p.avatar) s)) order by t.starts_at), '[]'::jsonb)
    from private.tournaments t
    where t.level = me.level and t.ends_at > now() - interval '21 days' and t.starts_at < now() + interval '15 days');
end $$;

create or replace function public.league_collection() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me record;
begin
  select * into me from private.league_require();
  return jsonb_build_object(
    'rewards', (select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'kind', w.kind, 'subject', w.subject,
        'tier', w.tier, 'title', w.title, 'detail', w.detail, 'season', s.name, 'at', w.created_at) order by w.created_at desc), '[]'::jsonb)
      from private.competitive_rewards w join private.seasons s on s.id = w.season_id where w.user_id = me.user_id),
    'titles', (select coalesce(jsonb_agg(jsonb_build_object('title', t.title, 'season', s.name) order by s.ends_on desc), '[]'::jsonb)
      from private.regional_titles t join private.seasons s on s.id = t.season_id where t.user_id = me.user_id),
    'pseudonym', (select pseudonym from private.competitive_profiles where user_id = me.user_id)
  );
end $$;

-- Practice: separate question pool, no rating effect; feedback includes the right answer.
create or replace function public.league_practice(p_subject text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me record;
begin
  select * into me from private.league_require();
  if not exists (select 1 from private.league_subjects where level = me.level and id = p_subject) then
    raise exception 'Invalid subject' using errcode = '22023';
  end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'prompt', q.prompt, 'options', q.options)), '[]'::jsonb)
    from (select * from private.question_bank q where q.level = me.level and q.subject = p_subject and q.pool = 'practice'
          and me.grade between q.grade_min and q.grade_max order by random()) q);
end $$;

create or replace function public.league_practice_check(p_question uuid, p_answer smallint) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me record; q private.question_bank;
begin
  select * into me from private.league_require();
  select * into q from private.question_bank where id = p_question and pool = 'practice' and level = me.level;
  if not found or p_answer is null or p_answer not between 0 and 2 then
    raise exception 'Invalid answer' using errcode = '22023';
  end if;
  return jsonb_build_object('right', p_answer = q.correct, 'correct', q.correct, 'explanation', q.explanation);
end $$;

-- ---------------------------------------------------------------------------------------------
-- 7. Season transition (platform verifier with MFA). Archives the active season, awards titles,
--    tier emblems and certificates, opens the next season and applies the soft reset.
-- ---------------------------------------------------------------------------------------------
create or replace function public.league_close_season(p_next_name text, p_next_start date, p_next_end date)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_old uuid := private.league_active_season();
  v_new uuid;
  v_start integer := private.league_setting('start_cr')::integer;
  v_factor numeric := private.league_setting('soft_reset_factor');
  x record;
begin
  if not private.is_verifier() or not private.mfa_ok() then raise exception 'Not authorized' using errcode = '42501'; end if;
  if v_old is null or p_next_name is null or p_next_start is null or p_next_end is null or p_next_end <= p_next_start then
    raise exception 'Invalid season' using errcode = '22023';
  end if;
  -- Settle anything still open first.
  update private.ranked_matches set expires_at = now() where status = 'open' and season_id = v_old;
  for x in select id from private.ranked_matches where status = 'open' and season_id = v_old loop
    perform private.league_settle(x.id);
  end loop;

  insert into private.regional_titles (season_id, user_id, level, grade, scope, region, title)
  select e.season_id, e.user_id, e.level, e.grade, e.scope, e.region,
    'Juara ' || case e.scope when 'nasional' then 'Nasional' else (select name from private.regions where code = e.region) end
      || ' · Kelas ' || e.grade || ' ' || upper(e.level) || ' · ' || s.name
  from private.leaderboard_entries e join private.seasons s on s.id = e.season_id
  where e.season_id = v_old and e.subject = 'semua' and e.rank = 1
  on conflict do nothing;

  insert into private.competitive_rewards (user_id, season_id, kind, subject, tier, title, detail)
  select r.user_id, v_old, 'sertifikat', r.subject, r.tier,
    'Sertifikat ' || s.name || ' · ' || (select name from private.league_subjects ls where ls.level = r.level and ls.id = r.subject),
    r.matches || ' pertandingan, ' || r.wins || ' menang, rating akhir ' || r.cr ||
      coalesce(', peringkat nasional terbaik ' || r.best_rank, '')
  from private.competitive_ratings r join private.seasons s on s.id = r.season_id
  where r.season_id = v_old and r.matches > 0
  on conflict do nothing;

  update private.seasons set status = 'archived', closed_at = now() where id = v_old;
  insert into private.seasons (name, starts_on, ends_on, status) values (p_next_name, p_next_start, p_next_end, 'active')
  returning id into v_new;

  for x in select * from private.competitive_ratings where season_id = v_old and matches > 0 loop
    insert into private.competitive_ratings (user_id, season_id, subject, level, grade, cr, tier)
    select x.user_id, v_new, x.subject, x.level, x.grade,
      greatest(0, round(v_start + (x.cr - v_start) * v_factor))::integer,
      (select t.id from private.league_tiers t where t.min_cr <= greatest(0, round(v_start + (x.cr - v_start) * v_factor)) order by t.min_cr desc limit 1);
    insert into private.rating_transactions (user_id, season_id, subject, kind, delta, cr_after)
    select x.user_id, v_new, x.subject, 'soft_reset', c.cr - x.cr, c.cr
    from private.competitive_ratings c where c.user_id = x.user_id and c.season_id = v_new and c.subject = x.subject;
  end loop;
  perform private.audit('league_season_closed', 'season', v_old, jsonb_build_object('next', v_new));
  return v_new;
end $$;

-- ---------------------------------------------------------------------------------------------
-- 8. Privileges
-- ---------------------------------------------------------------------------------------------
revoke all on function private.league_setting(text), private.league_active_season(), private.league_identity(uuid),
  private.league_require(), private.league_require_player(),
  private.league_rating(uuid, uuid, text, text, smallint), private.league_pseudonym(),
  private.league_refresh_boards(uuid, text, smallint, text),
  private.league_apply(private.ranked_matches, uuid, text, integer), private.league_settle(uuid), private.league_sweep(uuid)
  from public, anon, authenticated;
revoke all on function public.league_me(), public.league_join(text, boolean), public.league_update_profile(text, boolean, boolean),
  public.league_leave(), public.league_find_match(text, text), public.league_match(uuid), public.league_submit(uuid, smallint[]),
  public.league_board(text, text, smallint, uuid, text), public.league_history(text), public.league_seasons(),
  public.league_tournaments(), public.league_collection(), public.league_practice(text), public.league_practice_check(uuid, smallint),
  public.league_close_season(text, date, date)
  from public, anon;
grant execute on function public.league_me(), public.league_join(text, boolean), public.league_update_profile(text, boolean, boolean),
  public.league_leave(), public.league_find_match(text, text), public.league_match(uuid), public.league_submit(uuid, smallint[]),
  public.league_board(text, text, smallint, uuid, text), public.league_history(text), public.league_seasons(),
  public.league_tournaments(), public.league_collection(), public.league_practice(text), public.league_practice_check(uuid, smallint),
  public.league_close_season(text, date, date)
  to authenticated;
