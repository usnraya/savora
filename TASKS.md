# Rencana implementasi

Status: Pending, In Progress, Completed, Tested, Blocked. Completed tidak berarti Tested.

## Fase 1 — Fondasi
- Completed: inspeksi workspace dan dokumentasi awal.
- In Progress: Next.js, TypeScript strict, font lokal, token desain, dan kerangka responsif lima peran telah ditambahkan. Tampilan peran masih berupa keadaan kosong, belum dashboard fungsional.
- In Progress: lima migrasi berhasil diterapkan pada proyek Supabase yang ditetapkan untuk demo. Endpoint Auth merespons; login/logout dan otorisasi masih perlu diuji dengan akun fiktif terpisah. Pemeriksaan privilege memastikan fungsi peran tersedia, fungsi laporan dan XP tidak tersedia bagi authenticated. RLS dan akses lintas akun belum diverifikasi; provisioning akun demo masih pending.

## Fase 2 — Perlindungan inti
- In Progress: panduan bantuan publik telah diuji pada lebar 360px; versi berbahasa sederhana untuk SD dan pengujian browser ditambahkan. Daftar gerbang aktivasi fitur sensitif tersedia.
- Completed: migrasi 20261214000005 (Safe Space, moderasi, laporan, siklus kasus, rujukan, pusat sekolah/pemerintah, audit) diterapkan pada proyek demo. `supabase/tests/protection_workflow.sql` dijalankan pada proyek demo dalam transaksi yang di-rollback dan selesai tanpa galat; tidak ada data tersisa. Keluaran CLI tidak merinci tiap pernyataan.
- Completed (kode, belum teruji dengan akun): UI dan aksi server untuk Pusat Laporan (/lapor), Ruang Aman (/ruang-aman), moderasi (/moderasi), penerimaan (/penerimaan), jalur independen (/independen), Pusat Perlindungan Sekolah (/sekolah/kasus) dan Pemerintah (/pemerintah/kasus). Semua otorisasi tetap di fungsi database; aksi hanya memvalidasi input (Zod) dan memetakan galat ke pesan aman.
- Completed: 9 akun demo fiktif dibuat di proyek demo lewat scripts/seed-demo.mjs (kata sandi acak hanya di .env.demo.local, di-ignore git); login nyata dan peran terverifikasi; `demo_mode` = true. scripts/verify-workflow.mjs menjalankan alur laporan, penerimaan, penugasan operator, sekolah, rujukan, pemerintah, dan linimasa pelajar lewat API dengan akun nyata, termasuk penolakan lintas peran: lulus. E2E dengan sesi nyata (tests/e2e/demo-session.spec.ts): 6 lulus. Data uji fiktif tertinggal di proyek demo (1 cerita terbit, 3 laporan).
- Pending: penugasan petugas masih lewat SQL operator (private.assign_case); belum ada UI. Tes SQL RLS lain, audit aksesibilitas, proses safeguarding nyata belum ada. Fungsi lama tetap dicabut.
- Blocked: pengujian RLS lintas identitas memerlukan Supabase lokal dan Docker, belum tersedia; tes lockdown, assignment_foundation, learning_foundation, dan role_authorization belum dijalankan.

## Rebrand SAVORA dan landing V2
- Completed: landing page dirancang ulang (14 bagian), logo dan ikon SVG, maskot Asha vektor, navigasi dengan menu Eksplorasi dan laci seluler, /jelajah/[slug], /mulai, /kebijakan, FAQ aksesibel, pratinjau Safe Space interaktif yang hanya contoh. Nama produk di halaman publik, login, kerangka akun, dan Pusat Laporan diganti ke SAVORA. Diuji: lint, typecheck, 74 tes unit (termasuk validasi semua tautan dan aset), build, E2E landing pada 360/390/768/1024/1440/1920px tanpa gulir horizontal, menu, laci, FAQ.
- Pending: aset 3D clay WebP belum dibuat (SVG sementara dipakai, terdokumentasi di design.md); audit aksesibilitas otomatis (axe) dan uji kontras formal belum dijalankan; nama paket, README, dan dokumen lama masih memakai ASG di beberapa tempat.

## Fase 3 — Pembelajaran SD
- Completed (kode): empat latihan lokal (tanpa akun), `/sd/progres` dengan level, XP, dan tiga tantangan, tombol simpan hasil yang baru mengirim saat ditekan, server action tervalidasi, migrasi 7 (kuis Bahasa Indonesia, level, tantangan, fungsi SD-only dan demo-only), tes SQL `learning_xp.sql`. Diuji: lint, typecheck, unit (termasuk sinkron kunci jawaban dan seed), build.
- Completed (diuji): migrasi 7 diterapkan pada proyek demo; `learning_xp.sql` dijalankan pada proyek demo dalam transaksi rollback dan selesai tanpa galat (keluaran CLI hanya baris terakhir); E2E akun SD nyata lulus (simpan hasil memberi XP, progres tampil, pelajar SMP ditolak). Data uji: akun SD demo kini punya XP fiktif.
- Pending: tes konkurensi nyata; ambang level asumsi; belum ada turnamen, papan peringkat privat, materi per kelas lain, atau XP untuk SMP/SMA. Kunci jawaban ada di browser (bukan anti-kecurangan).

## Aplikasi seluler SD (SAVORA Play)
- Completed: aplikasi seluler `/sd/app` dengan 5 menu bawah dan 8 layar (Beranda, Belajar, Bermain, Prestasi dengan tab Pencapaian/Badge/Level, Profil, Bantuan, Lapor Bantuan, Perkembangan laporan); login SD langsung ke aplikasi; peran diperiksa server pada tiap permintaan. Diuji: lint, typecheck, 96 tes unit, build, E2E tamu ditolak untuk semua rute, E2E akun SD nyata di 390px (menu bawah, Belajar, Bermain/Prestasi, Bantuan, akun lain ditolak) tanpa gulir horizontal, tangkapan layar diperiksa manual. Pengiriman laporan dari aplikasi SD diuji di E2E tetapi belum dijalankan ulang setelah perubahan terakhir.
- Pending: aset ilustrasi 3D (Asha vektor sementara); IPA/IPS/PPKn dan turnamen belum ada; profil belum punya nama atau avatar; audit aksesibilitas formal.

## Demo pasang aplikasi (PWA)
- Completed: bagian "Pasang aplikasi sesuai jenjangmu" di landing (SD, SMP, SMA), halaman `/instal/[jenjang]` dengan manifest khusus per jenjang (`/manifest/[jenjang]`, id dan start_url `/buka/[jenjang]`, ikon 192/512/maskable), tombol pasang memakai prompt bawaan peramban atau langkah manual (Android, komputer, iPhone/iPad), `/buka/[jenjang]` sebagai peluncur: tamu ke login lalu kembali ke app yang dipilih (daftar putih tetap), pengguna masuk ke app-nya, akun dengan peran lain ke /akses-ditolak. Diuji: lint, typecheck, 102 tes unit, build, E2E install (5 tes), dan alur peluncur dengan akun SD, SMP, SMA, serta SMP ke app SMA (ditolak).
- Pending: bukan aplikasi toko resmi (tidak ada App Store atau Google Play, ditulis jelas di halaman); belum ada service worker atau mode luring; pemasangan nyata di perangkat Android/iPhone belum diuji; app SMP dan SMA masih berupa dasbor kerangka, belum seperti app SD.

## Aplikasi seluler SMP (SAVORA Connect, `/smp/app`)
- Completed (kode): cangkang bersama `components/student-app` (dipakai SMP dan nanti SMA), seragam putih-biru, 5 menu bawah (Beranda, Belajar, Safe Space, Komunitas, Profil) dengan gerak saat kursor/fokus, Safe Space (tulis, status, revisi, dukungan, tanggapan; memakai fungsi database yang sudah diuji), Lapor kejadian dan perkembangan laporan, Bantuan, Profil; login SMP dan peluncur `/buka/smp` langsung ke app. Diuji: lint, typecheck, build, 114 tes unit, E2E tamu ditolak untuk semua rute SMP, E2E akun SMP nyata (menu bawah, Safe Space, bantuan, penolakan akun SD/SMA).
- Written, belum diterapkan: migrasi 20261214000008 (enam latihan SMP, XP, level, tantangan, fungsi khusus kelas 7–9) dan 20261214000009 (Study Circle termoderasi untuk kelas 7–12 usia 13+), tes SQL `smp_learning.sql` dan `study_circle.sql`, UI latihan, progres, badge, tantangan, Study Circle, dan antrean moderasi `/moderasi/belajar`. Sampai migrasi diterapkan dan tes SQL lulus, halaman Belajar, Progres, dan Study Circle menampilkan "belum dapat dimuat" dan tidak boleh diklaim berfungsi.
- Pending: ilustrasi 3D; menu Safe Space/Komunitas di SMA; notifikasi; pengaturan profil; mode luring.

## Aplikasi seluler SMA (SAVORA Rise, `/sma/app`)
- Completed (kode): cangkang bersama `StudentShell` dengan tema lavender dan seragam putih-abu, 5 menu bawah (Beranda, Belajar, Safe Space, Eksplorasi, Profil), Safe Space, Study Circle, Lapor/Pelaporan privat, dan Bantuan memakai tampilan yang sama dengan SMP (`components/student-app/views`, aksi bersama `app/murid-actions.ts` dengan tujuan dari daftar putih smp/sma). Fokus **pertumbuhan pribadi, bukan peringkat**: Eksplorasi berisi refleksi minat (18 pernyataan, skor dihitung server), jelajah jurusan dan karier (gambaran umum tanpa nama kampus, beasiswa, atau tanggal), rencana masa depan (tujuan, checklist persiapan umum), dan jurnal refleksi pribadi. Tidak ada XP, level, badge, atau papan peringkat di SMA. Login SMA dan `/buka/sma` langsung ke app. Diuji: lint, typecheck, build, 125 tes unit, E2E SMA/SMP/pasang (dengan akun nyata, kecuali fitur yang butuh migrasi baru).
- Written, belum diterapkan: migrasi 20261214000010 (profil minat, tujuan, refleksi; hanya terlihat pemiliknya; batas 20 tujuan aktif dan 200 catatan) dan tes SQL `sma_growth.sql`. Hingga diterapkan, halaman Minat, Rencana, Jurnal, dan ringkasan beranda menampilkan "belum dapat dimuat".
- Pending: ilustrasi 3D; mata pelajaran SMA (tertulis Dalam rencana); portofolio, notifikasi, dan pengaturan profil; konselor atau pendamping nyata tidak ada dan tidak boleh diklaim.

## Tata letak responsif SD/SMP/SMA
- Completed: bingkai ponsel dihapus dari web app. Ponsel memenuhi layar dengan navigasi bawah; tablet memakai kolom lebih luas dan grid; desktop memakai navigasi samping dan area konten lebar. Tidak mengubah landing atau fungsi database. Diuji lewat tests/e2e/responsive.spec.ts dengan akun demo di 360, 390, 768, 1024, 1440, dan 1920px untuk lima halaman tiap jenjang; tidak ada gulir horizontal, navigasi bawah/samping sesuai lebar; 4 tes lulus. Tangkapan layar tablet dan desktop diperiksa manual.
- Pending: uji pada perangkat fisik dan audit aksesibilitas formal.

## Fase 4 — Pengalaman pelajar
- Pending: dashboard SMP/SMA, komunitas termoderasi sesuai usia, eksplorasi, profil, dan notifikasi.

## Fase 5 — Institusi
- In Progress: SAVORA School memiliki shell khusus, navigasi, dashboard kasus yang ditugaskan (bukan statistik seluruh sekolah), tabel dengan filter status, detail kasus, tindak lanjut, dan daftar kasus yang statusnya sedang dirujuk. Identitas pelapor tidak ditampilkan. Fungsi kasus menggunakan RPC school_cases dan CaseCard yang sudah ada; tidak menambah hak akses atau migrasi database. E2E school.spec.ts: 16 tes lulus (termasuk simulasi verifikasi/filter dan direktori rujukan fiktif) (tamu/akun SMP ditolak, guru BK melihat kasus ditugaskan, 404 kasus tak ada, semua halaman pada 390/1440px); lint, build, typecheck, dan 125 tes unit lulus.
- Pending: verifikasi pelajar, daftar pelajar, program edukasi, analitik seluruh sekolah, tim & hak akses, audit UI, pengaturan sekolah. Halamannya menampilkan status "Belum tersedia", tanpa data rekaan. Daftar rujukan hanya berdasarkan status kasus saat ini, bukan riwayat atau penerimaan lembaga. Dashboard pemerintah belum dirancang ulang.

## Fase 6 — Verifikasi
- In Progress: lint, typecheck, 45 tes unit dan build lulus setelah instalasi Supabase CLI. Tes unit mencakup lima kerangka peran; E2E penolakan tanpa sesi lulus. Akses terautentikasi dan layout peran di browser belum diverifikasi. Lima migrasi diterapkan pada proyek demo; tes SQL peran belum dieksekusi dan Docker lokal belum tersedia. Seed, integrasi Supabase dan audit aksesibilitas masih pending.

Setiap fase memerlukan lint, typecheck, tes relevan, build, dan pembaruan dokumentasi. Pekerjaan sensitif tidak boleh dianggap aman hanya karena tampilan tersedia.

## Rank kelas (16 Des 2026)
- Liga sempat dibuat (migrasi 20 dan 21) lalu dihapus atas permintaan pemilik produk: halaman dihapus, migrasi 23 menghapus semua tabel dan fungsi liga (disetujui, uji rollback lulus, diterapkan ke demo). Yang tetap: `private.regions`, kolom wilayah sekolah, `league_identity`, `league_require` (dipakai Rank).
- Completed (kode): migrasi 22 `learning_rank` (XP belajar, sejenjang dan sekelas, kota/provinsi/nasional, nama samaran, bisa disembunyikan), tab Rank di Prestasi SD dan bagian Rank di Progres SMP. Diuji: tes SQL `learning_rank.sql` lulus dalam transaksi rollback di demo.
- Completed (diuji): migrasi 22 diterapkan ke demo; `learning_rank.sql` lulus di demo; E2E Prestasi SD (tab Rank, Kota dan Nasional, tanpa gulir horizontal) dan cek Rank SMP lulus.
- Completed: tampilan Rank dengan kartu posisi, podium 3 besar, dan daftar; 26 pemain contoh fiktif (SD kelas 5, SMP kelas 8, enam kota) dari `scripts/seed-rank-demo.sql` di demo, ditandai sebagai akun contoh di layar.
- Completed (diuji): migrasi 24 (nama Rank dipilih dari daftar aman: hewan, kata, angka; tanpa ketik bebas) diterapkan ke demo setelah uji rollback; form di Profil SD dan SMP; E2E ganti nama di Profil lalu tampil di Rank lulus.
- Migrasi 25 (nama Rank ditulis sendiri dengan pemeriksaan server): diterapkan ke demo; tes SQL dan E2E (kata kasar ditolak, nama sah tampil di Rank) lulus. Risiko tersisa: nama asli tidak bisa dideteksi otomatis dan belum ada moderasi manusia untuk nama.
- Pending: SMA belum punya XP sehingga belum ada Rank.
- Completed (diuji): migrasi 26 (SD adaptif per kelas) diterapkan ke demo setelah uji rollback; `learning_xp.sql` dan `learning_rank.sql` lulus di demo. Tujuh kuis baru (kelas 1–2: berhitung, membaca, tubuhku, berbagi; kelas 3–4: perkalian, cerita, wujud-benda) dan tiga tantangan baru; server menolak kuis dan tantangan di luar kelas siswa. Akun demo fiktif kelas 1 dan kelas 3 (`scripts/seed-grade-demo.mjs`). E2E `sd-grade.spec.ts` dan `sd-app.spec.ts` lulus.
- Pending: materi kelas 1–4 adalah draf prototipe dan perlu ditinjau guru. Tombol "Dengarkan" (suara bawaan peramban) untuk kelas 1–2 belum dibuat. Profil kelas 1–2 masih memakai form nama Rank yang perlu mengetik.
- Migrasi 27 (pendaftaran mandiri SMP dengan Google, semua fitur SMP terbuka; perubahan aturan produk 16 Des 2026): diterapkan ke demo setelah persetujuan; tes SQL lulus di demo, unit test dan E2E layar lulus. Alur Google sungguhan belum diuji. Risiko: kelas/umur diisi sendiri.

