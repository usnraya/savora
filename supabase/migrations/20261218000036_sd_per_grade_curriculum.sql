-- SAVORA: SD learning per grade. Each kelas 1–6 now has its own lessons (subjects and safety),
-- instead of sharing a two-grade band. Additive and data-preserving: existing completions, XP and
-- claims are kept; only grade ranges, eighteen new quizzes and challenge requirements change.
-- The grade still comes only from trusted school data (private.sd_grade). Content is a fictional
-- prototype draft for teacher review. Indexes mirror lib/learning/sd-lessons.ts (checked in tests).

-- Existing quizzes: one grade each.
update private.learning_quizzes set grade_min = 1, grade_max = 1 where id in ('berhitung', 'membaca', 'tubuhku');
update private.learning_quizzes set grade_min = 2, grade_max = 2 where id in ('berbagi');
update private.learning_quizzes set grade_min = 3, grade_max = 3 where id in ('perkalian', 'cerita', 'wujud-benda');
update private.learning_quizzes set grade_min = 4, grade_max = 4 where id in ('pertemanan', 'keamanan-digital');
update private.learning_quizzes set grade_min = 5, grade_max = 5 where id in ('matematika', 'bahasa-indonesia', 'ipa');
update private.learning_quizzes set grade_min = 6, grade_max = 6 where id in ('ips', 'ppkn');

-- New quizzes, one grade each.
insert into private.learning_quizzes (id, answers, xp, grade_min, grade_max) values
  ('panca-indra', array[1,0,2]::smallint[], 10, 1, 1),
  ('perasaanku', array[0,1,0]::smallint[], 10, 1, 1),
  ('nilai-tempat', array[0,1,2,1]::smallint[], 10, 2, 2),
  ('kalimat', array[1,0,2,1]::smallint[], 10, 2, 2),
  ('aturan', array[2,1,0]::smallint[], 10, 2, 2),
  ('rahasia', array[1,0,2]::smallint[], 10, 2, 2),
  ('minta-tolong', array[0,1,2,1]::smallint[], 10, 3, 3),
  ('aman-online', array[1,0,2]::smallint[], 10, 3, 3),
  ('pembagian', array[0,1,2,1]::smallint[], 10, 4, 4),
  ('sinonim', array[1,0,2]::smallint[], 10, 4, 4),
  ('gaya', array[0,1,2,0]::smallint[], 10, 4, 4),
  ('keragaman', array[1,0,2,1]::smallint[], 10, 4, 4),
  ('jejak-digital', array[1,0,2,1]::smallint[], 10, 5, 5),
  ('berani-bersuara', array[1,0,2]::smallint[], 10, 5, 5),
  ('bangun-ruang', array[1,0,2,1]::smallint[], 10, 6, 6),
  ('fakta-opini', array[0,1,2]::smallint[], 10, 6, 6),
  ('tata-surya', array[1,0,2,1]::smallint[], 10, 6, 6),
  ('kenalan-online', array[1,0,2,1]::smallint[], 10, 6, 6)
  on conflict (id) do nothing;

-- Challenges: 'mulai-hebat' stays for every grade. Every grade gets a safety and an explorer challenge.
update private.learning_challenges set grade_min = 1, grade_max = 1, min_count = 2,
  required_quizzes = array['tubuhku', 'perasaanku'] where id = 'aman-awal';
update private.learning_challenges set grade_min = 1, grade_max = 1, min_count = 5,
  required_quizzes = array['berhitung', 'membaca', 'panca-indra', 'tubuhku', 'perasaanku'] where id = 'jelajah-awal';
update private.learning_challenges set grade_min = 3, grade_max = 3, min_count = 5,
  required_quizzes = array['perkalian', 'cerita', 'wujud-benda', 'minta-tolong', 'aman-online'] where id = 'jelajah-tengah';
update private.learning_challenges set grade_min = 4, grade_max = 4, min_count = 2,
  required_quizzes = array['pertemanan', 'keamanan-digital'] where id = 'teman-aman';
update private.learning_challenges set grade_min = 5, grade_max = 5, min_count = 5,
  required_quizzes = array['matematika', 'bahasa-indonesia', 'ipa', 'jejak-digital', 'berani-bersuara'] where id = 'semua-latihan';

insert into private.learning_challenges (id, xp, required_quizzes, min_count, grade_min, grade_max) values
  ('aman-k2', 15, array['berbagi', 'rahasia'], 2, 2, 2),
  ('jelajah-k2', 25, array['nilai-tempat', 'kalimat', 'aturan', 'berbagi', 'rahasia'], 5, 2, 2),
  ('aman-k3', 15, array['minta-tolong', 'aman-online'], 2, 3, 3),
  ('jelajah-k4', 25, array['pembagian', 'sinonim', 'gaya', 'keragaman', 'pertemanan', 'keamanan-digital'], 6, 4, 4),
  ('aman-k5', 15, array['jejak-digital', 'berani-bersuara'], 2, 5, 5),
  ('aman-k6', 15, array['kenalan-online', 'fakta-opini'], 2, 6, 6),
  ('jelajah-k6', 25, array['bangun-ruang', 'fakta-opini', 'tata-surya', 'ips', 'ppkn', 'kenalan-online'], 6, 6, 6)
  on conflict (id) do nothing;
