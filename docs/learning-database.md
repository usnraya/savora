# Belajar SD: XP, level, dan tantangan

Status: migrasi `20261214000007_learning_xp_levels_challenges.sql` diterapkan pada proyek demo; `learning_xp.sql` dijalankan sekali di sana dalam transaksi rollback tanpa galat, dan E2E akun SD nyata lulus. Bukan uji RLS lokal penuh dan bukan uji konkurensi. Fondasi lama (`20261214000003`) sudah ada pada proyek demo dengan akses klien dicabut.

## Aturan
- Penilaian di server: `submit_learning_quiz(quiz_id, answers)` hanya menerima ID kuis dan indeks jawaban. Identitas dari `auth.uid()`, peran dan kelas dari tabel tepercaya (`require_sd`: membership `student` dan kelas 1–6, mode demo aktif). XP hanya diberikan sekali, saat semua jawaban benar pertama kali.
- Empat kuis: keamanan-digital, pertemanan, matematika, bahasa-indonesia (10 XP masing-masing). Indeks jawaban di browser dan seed SQL dijaga sinkron oleh `tests/learning.test.ts`.
- Level diturunkan dari total XP (kuis + tantangan) lewat `private.learning_levels` (ambang 0, 15, 30, 50, 70, 90). Ambang adalah asumsi produk, bukan aturan yang disetujui.
- Tantangan: `mulai-hebat` (dua latihan apa saja, 10 XP), `teman-aman` (keamanan digital + pertemanan, 15 XP), `semua-latihan` (keempat latihan, 25 XP). Hadiah diambil sekali lewat `claim_learning_challenge`; kunci unik `(user_id, challenge_id)` mencegah ganda.
- `my_learning_progress()` hanya mengembalikan progres milik pemanggil. Tidak ada papan peringkat, streak, penghitung waktu, atau perbandingan antarpelajar di sini. Rank kelas (`learning_rank`) sejenjang dan sekelas, per sekolah/kota/provinsi/nasional, nama samaran, bisa disembunyikan (`set_rank_visibility`). Sejak migrasi 42 urutannya memakai poin tanding (`duel_start`, `duel_submit`, `duel_state`): 5 soal yang sama untuk dua pemain, kunci jawaban dan skor hanya di server, menang/kalah per tier (Perunggu +30/−5, Perak +25/−10, Emas +20/−15, Platinum +15/−20, Berlian +10/−25), poin minimal 0, maksimal 10 tanding per hari. Data contoh: `scripts/seed-duel-demo.sql`.
- Semua tabel privat memakai RLS tanpa kebijakan dan tanpa hak klien; fungsi pembantu tertutup. Aksi XP dan klaim dicatat di `private.audit_log` tanpa jawaban.

## UI
`/sd/progres` (hanya `student_sd`, server memeriksa ulang) menampilkan level, XP, latihan, dan tantangan. Latihan tetap dapat dikerjakan tanpa akun; setelah memeriksa jawaban muncul tombol **Simpan hasil dan XP** yang baru mengirim setelah ditekan. Server action memvalidasi input dengan Zod dan memetakan galat ke pesan tetap.

## Batasan
- Kunci jawaban ada di kode browser, jadi penilaian server bukan anti-kecurangan dan bukan bukti belajar.
- Tidak ada versi konten, riwayat percobaan, pembatasan frekuensi, atau uji konkurensi nyata. Perubahan soal memerlukan migrasi dan versi.
- Hanya pelajar SD yang memiliki alur ini; SMP/SMA belum memiliki XP.
- Uji: `supabase/tests/learning_xp.sql` (menggantikan `learning_foundation.sql` yang mengasumsikan klien tanpa akses) belum menguji paralelisme.

## Kelompok kelas SD (migrasi 26)
- `private.learning_quizzes` dan `private.learning_challenges` punya `grade_min`/`grade_max` (1–6). Mapel lama untuk kelas 5–6, keamanan digital dan pertemanan untuk kelas 3–6, kuis baru untuk kelas 1–2 dan 3–4.
- `private.sd_grade(uid)` membaca kelas dari `private.league_identity` (data sekolah tepercaya). Kelas tidak diketahui berarti tidak ada kuis yang bisa dikirim (gagal tertutup).
- `submit_learning_quiz` menolak kuis di luar kelas (`Quiz not for this grade`, 42501). `claim_learning_challenge` dan `claimable_challenges` di `my_learning_progress` hanya untuk tantangan kelas siswa.
- `public.my_learning_plan()` mengembalikan `{grade, quizzes, challenges}` milik sendiri; aplikasi memakai ini untuk menyaring materi, tidak pernah mengirim kelas dari klien.
- Penyelesaian dan XP lama tetap tersimpan bila siswa naik kelas.

