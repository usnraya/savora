# Pengujian

Jalankan `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:e2e`, dan `npm run build`. Tes E2E membutuhkan browser Chromium Playwright (`npx playwright install chromium`). `supabase/tests/protection_workflow.sql` (alur Safe Space, laporan, kasus, rujukan, penolakan) telah dijalankan sekali pada proyek demo dalam transaksi yang di-rollback tanpa galat; hasil per pernyataan tidak dicatat. Tes SQL `supabase/tests/lockdown.sql` hanya boleh dijalankan pada Supabase lokal yang terisolasi; tes tersebut belum menggantikan audit otorisasi menyeluruh. `supabase/tests/protection.sql` merupakan tes historis yang tidak sesuai dengan lockdown saat ini.

## Hasil terakhir

- Lint, typecheck, dan build: lulus setelah perubahan navigasi akun dan kerangka peran.
- Unit: 45 tes lulus termasuk kerangka lima peran, otorisasi dan konfigurasi; autentikasi dan peran menggunakan mock, bukan pengujian Supabase nyata atau keamanan menyeluruh.
- E2E otorisasi: penolakan tanpa sesi untuk lima rute dan akses latihan publik lulus. Layout saat terautentikasi dan akses lintas peran belum diuji terhadap Supabase nyata.
- SWC: binary native terpotong; `npm ci` memulihkan binary. Build native Next.js dengan Turbopack lulus.
- E2E: 14 tes lulus saat dijalankan ulang dengan satu worker tanpa build bersamaan. Putaran sebelumnya gagal satu tes setelah Fast Refresh dan navigasi form sebelum interaktivitas; kondisi tersebut masih perlu dicegah atau diuji pada build produksi. Ini bukan audit aksesibilitas menyeluruh; sesi Supabase nyata belum diuji.
- SQL/RLS: belum dijalankan. Supabase CLI 3.6.0 terpasang lokal; Docker Desktop gagal dipasang dan belum ditemukan.

Jangan menyimpulkan kesiapan produksi atau keamanan kasus dari hasil ini.

Hasil terakhir (Fase 2, UI dan aksi server): lint, typecheck, 64 tes unit (termasuk aksi server dengan database dimock), build, dan 24 tes E2E lulus; 1 tes E2E dilewati karena Supabase terkonfigurasi. E2E Fase 2 hanya memeriksa bahwa tamu tanpa sesi diarahkan keluar. Belum diuji: alur dengan sesi nyata, RLS lewat aplikasi, audit aksesibilitas.

Uji dengan sesi nyata (proyek demo, akun fiktif): scripts/verify-workflow.mjs (fase a, penugasan operator, b, c) lulus; mencakup Safe Space, laporan, penerimaan, sekolah, rujukan, pemerintah, linimasa pelajar tanpa data internal, serta penolakan lintas peran. tests/e2e/demo-session.spec.ts: 6 lulus. Ini bukan pengganti uji RLS lokal, uji konkurensi, atau audit aksesibilitas, yang belum dilakukan.

XP SD: `supabase/tests/learning_xp.sql` lulus pada proyek demo (rollback), serta `tests/e2e/demo-session.spec.ts` blok "SD: XP, level" (2 tes) lulus. Belum: konkurensi, audit aksesibilitas.

Landing SAVORA V2: tests/landing.test.tsx (render server, semua tautan anchor dan internal menuju rute nyata, tidak ada berkas gambar hilang, satu h1) dan tests/e2e/landing.spec.ts (6 lebar layar, menu Eksplorasi dengan Escape, laci seluler, FAQ, pratinjau Safe Space tidak mengirim permintaan, halaman pratinjau, /mulai, /kebijakan) lulus. Tangkapan layar 360/768/1440/1920 diperiksa manual; tidak ada galat konsol. Belum: audit aksesibilitas otomatis dan uji kontras formal.

Aplikasi SD (`/sd/app`): tests/sd-app.test.tsx (navigasi bawah, XpCard, pemilihan tab aman), tests/learning.test.ts (level, badge, kunci jawaban), tests/e2e/sd-app.spec.ts (8 rute menolak tamu; dengan akun SD demo pada 390px: semua menu bawah, Belajar, Bermain, Prestasi, Bantuan, penolakan akun lain). Uji kirim laporan SD ada di spec tetapi belum dijalankan ulang. Belum: audit aksesibilitas, uji pada perangkat nyata.

Demo pasang aplikasi: tests/apps.test.ts (manifest per jenjang, hanya tiga ID dikenal), tests/auth.test.ts (kembali ke peluncur hanya lewat daftar putih), tests/e2e/install.spec.ts (manifest, login dengan next, landing, 404). Alur peluncur dengan akun nyata diperiksa lewat skrip lokal (SD, SMP, SMA, dan penolakan lintas jenjang). Belum diuji: pemasangan di Android/iPhone/Chrome desktop yang sebenarnya.

Aplikasi SMP: tests/smp-actions.test.ts, tests/smp-learning.test.ts (kunci jawaban dan ambang level sinkron dengan migrasi 8), tests/study-actions.test.ts, tests/e2e/smp-app.spec.ts. Migrasi 8 dan 9 serta tes SQL smp_learning.sql dan study_circle.sql BELUM diterapkan atau dijalankan. Belum diuji: pemasangan pada perangkat nyata, audit aksesibilitas.

Aplikasi SMA: tests/growth.test.ts (skor minat sinkron dengan SQL, aksi, tanpa nama kampus), tests/student-actions.test.ts (tujuan aksi dari daftar putih), tests/e2e/sma-app.spec.ts. Migrasi 10 dan tes SQL sma_growth.sql belum diterapkan atau dijalankan.

Responsif SD/SMP/SMA: tests/e2e/responsive.spec.ts mengunjungi lima halaman tiap jenjang pada 360/390/768/1024/1440/1920px, memeriksa tidak ada gulir horizontal dan posisi navigasi; 4 tes lulus. Bingkai ponsel dihapus. Belum diuji pada perangkat fisik.

School Protection Center: tests/e2e/school.spec.ts (15 tes) lulus: tamu/akun SMP ditolak, kasus guru BK, detail dan filter, 404, semua modul di 390 dan 1440px tanpa gulir horizontal. Tangkapan layar desktop dan ponsel diperiksa. Belum: audit aksesibilitas formal, uji perangkat fisik, dan fitur yang masih berlabel belum tersedia.

Sekolah demo: school.spec.ts 16 tes lulus. Menu aktif (aria-current) menandai halaman saat ini; verifikasi dan filter simulasi berfungsi sementara dan hilang saat reload; direktori mitra rujukan berlabel fiktif serta kontak berakhiran .invalid. Console Next dev menampilkan  saat putaran panjang, tetapi semua tes tetap lulus; browser console error halaman nol pada tangkapan layar sebelumnya.

Tanding dan rank poin (migrasi 42, 18 Des 2026): `supabase/tests/rank_duels.sql` (pasangan sejenjang-sekelas, tanpa kunci jawaban ke klien, poin per tier, batas 0, seri, kedaluwarsa 24 jam, batas 10 per hari, hak akses), `learning_rank.sql`, dan `sma_rank.sql` lulus di proyek demo (rollback). `tests/rank.test.ts` (aksi tanding, tier sama dengan migrasi) lulus. E2E akun demo: `sd-app.spec.ts`, `smp-app.spec.ts`, `sma-app.spec.ts` lulus, termasuk alur Tanding (helper `tests/e2e/helpers/duel.ts`). Belum: uji beban banyak pemain bersamaan.
