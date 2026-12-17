-- SAVORA: tiga latihan SD baru (IPA, IPS, PPKn). Aditif: hanya menambah baris kunci jawaban.
-- Indexes mirror lib/learning/sd-lessons.ts (checked in tests/learning.test.ts). Grading, XP (sekali
-- per latihan) and levels keep using submit_learning_quiz and my_learning_progress unchanged.
-- Challenges are not changed: 'semua-latihan' still lists the original four quizzes.
insert into private.learning_quizzes (id, answers, xp) values
  ('ipa', array[0,0,1,1,2]::smallint[], 10),
  ('ips', array[1,0,2,0,1]::smallint[], 10),
  ('ppkn', array[0,1,1,0,1]::smallint[], 10)
  on conflict (id) do nothing;
