# SAVORA

**Safe to Learn. Brave to Speak. Ready to Rise.**

> Seorang anak dirundung di grup kelas. Ia ingin cerita, tapi takut ketahuan dan tidak tahu harus ke siapa. Gurunya baru tahu berminggu-minggu kemudian, dan dinas pendidikan tidak pernah tahu sekolah mana yang paling butuh pendampingan.
>
> **SAVORA menutup celah itu dalam satu platform:** anak belajar dan bercerita dengan aman, sekolah menindaklanjuti laporan dengan rapi, dan pemerintah tahu tepat ke sekolah mana sosialisasi harus didahulukan, tanpa pernah melihat identitas pelapor.

| | |
|---|---|
| Aplikasi (hosting) | **https://savora-id.vercel.app** |
| Repository | https://github.com/usnraya/savora (monorepo: frontend, backend, database) |
| Video demo | https://drive.google.com/drive/folders/1JDd_VS7074qgvKLb9ZgwSBmRM5D9kK4P?usp=drive_link |
| Akses juri | [docs/akses-juri.md](docs/akses-juri.md) (akun demo ada di catatan formulir pengumpulan) |
| Lomba | Web Application, Techcomfest 2027 |
| Tim | Ketua: **Ni Putu Rahayu Widiasih** · Anggota: **Darrell Yuva Alghany** |
| Sub-tema | **Sub-Tema 3: Smart Lifestyle & Digital Wellbeing** |
| SDG | SDG 3 (utama), SDG 16 (pendukung) |
| Konsep | One App, One Account, Multiple Experiences |

> Prototipe dengan data fiktif. Semua akun, sekolah, laporan, dan kasus di dalamnya contoh. Jangan masukkan data pribadi atau laporan sungguhan. SAVORA bukan layanan darurat dan tidak berafiliasi dengan lembaga resmi mana pun.

---

## Masalah yang diselesaikan

1. **Anak tidak punya tempat aman untuk bercerita.** Tekanan belajar, perundungan, dan perundungan siber sering dipendam karena takut identitasnya terbuka.
2. **Belajar, dukungan, dan perlindungan berjalan terpisah.** Anak harus pindah-pindah aplikasi, dan saat butuh bantuan tidak tahu harus ke mana.
3. **Laporan di sekolah tidak tertata.** Laporan dicatat di kertas atau chat pribadi, sehingga status dan tindak lanjutnya tidak jelas.
4. **Sosialisasi pencegahan tidak tepat sasaran.** Pemerintah tidak punya data sekolah mana yang paling banyak menerima laporan.

## Kenapa Sub-Tema 3 (Digital Wellbeing)

| Fokus sub-tema | Jawaban SAVORA |
|---|---|
| Keseimbangan hidup digital | Keberhasilan diukur dari seberapa banyak anak terbantu, bukan lamanya di aplikasi. |
| Mengelola stres dan kesehatan mental | Safe Space yang dimoderasi manusia, panduan bantuan, orang tepercaya, dan jalur lapor rahasia. |
| Produktivitas dan kualitas hidup | Materi dan latihan per kelas, tanding cerdas cermat harian dengan batas 10 kali per hari, peringkat, rencana kampus dan karier untuk SMA. |
| Lingkungan yang aman (SDG 16) | Laporan ditangani sekolah; pemerintah memakai jumlah laporan untuk sosialisasi pencegahan. |

---

## Satu platform, tiga web

SAVORA dibuka dari satu alamat dengan tiga pintu masuk. Hak akses ditentukan oleh penugasan di database, bukan oleh pilihan di layar.

| Web | Untuk | Pintu masuk |
|---|---|---|
| Aplikasi pelajar | Pelajar SD, SMP, SMA | [`/masuk`](https://savora-id.vercel.app/masuk) atau daftar dengan Google di [`/daftar`](https://savora-id.vercel.app/daftar) |
| Web sekolah (SAVORA School) | Guru BK, wali kelas, admin sekolah | [`/portal`](https://savora-id.vercel.app/portal) lalu `/sekolah/dashboard` |
| Web pemerintah (SAVORA Protect) | Petugas pemerintah daerah | [`/portal`](https://savora-id.vercel.app/portal) lalu `/pemerintah/dashboard` |

Website umum ada di [`/beranda`](https://savora-id.vercel.app/beranda): kenal SAVORA, panduan bantuan, dan contoh latihan tanpa login.

### 1. Aplikasi pelajar: tampilan menyesuaikan jenjang

| Pengalaman | Jenjang | Fitur utama |
|---|---|---|
| **SAVORA Play** | SD kelas 1–6 | Materi bergambar dan kuis per kelas, permainan edukatif (Aman atau Tidak, Kuis Kilat), XP dan prestasi, tanding cerdas cermat dan peringkat, edukasi keamanan diri, bantuan berbahasa sederhana, lapor, ditemani maskot Asha |
| **SAVORA Connect** | SMP kelas 7–9 | Materi dan latihan per mapel, XP, tanding cerdas cermat dan peringkat, komunitas belajar yang dimoderasi, Safe Space, orang tepercaya, lapor |
| **SAVORA Rise** | SMA kelas 10–12 | Materi dan latihan, XP, tanding cerdas cermat dan peringkat, refleksi minat, jelajah jurusan dan karier, rencana kampus dan beasiswa, Safe Space, lapor |

#### Tanding dan peringkat (SD, SMP, SMA)

Setiap hari siswa bisa **menantang pemain lain** sekelas dan sejenjang dalam pertandingan akademik ala cerdas cermat: dua pemain menjawab 5 soal yang sama, skor lebih tinggi menang.

- **Poin**: menang menambah poin, kalah mengurangi poin, seri tidak mengubah poin. Poin tidak pernah di bawah 0.
- **Makin tinggi makin sulit**: tiap tier memberi poin menang lebih kecil dan risiko kalah lebih besar.

| Tier | Poin | Menang | Kalah |
|---|---|---|---|
| Perunggu | 0–199 | +30 | −5 |
| Perak | 200–499 | +25 | −10 |
| Emas | 500–899 | +20 | −15 |
| Platinum | 900–1399 | +15 | −20 |
| Berlian | 1400+ | +10 | −25 |

- **Leaderboard** tingkat sekolah, kota, provinsi, dan nasional, hanya dengan **nama samaran**. Siswa bisa menyembunyikan diri.
- **Adil dan aman**: kunci jawaban hanya di server, skor dihitung server, maksimal 10 tanding per hari, dan tidak ada hadiah nyata. Jawaban yang tidak dikirim dalam 24 jam setelah lawan bergabung dihitung 0.

Semua jenjang punya **Kabar**: notifikasi status laporan, tugas kelas, dan program sekolah, termasuk notifikasi push. Aplikasi bisa dipasang di HP (PWA).

### 2. Web sekolah (SAVORA School)

Untuk staf sekolah. Login wajib memakai **verifikasi dua langkah (MFA)**.

| Menu | Isi |
|---|---|
| **Beranda** | Ringkasan kasus yang ditugaskan: aktif, butuh bantuan segera, perlu tindakan, risiko tinggi. Daftar yang perlu perhatian lebih dulu. |
| **Laporan kasus** | Tab Semua, Aktif, Perlu tindakan, Ditutup. Tiap kasus: ubah status, penilaian risiko oleh petugas, catatan internal, pesan untuk pelajar, dan riwayat kasus. Identitas pelapor tidak ditampilkan. |
| **Siswa & akun** | Daftar siswa, impor kelas dari `.xlsx`, kode aktivasi, kartu QR untuk SD, dan Komputer kelas (izin dan sesi login SD di lab sekolah). |
| **Program, tugas & BK** | Program sekolah, tugas kelas, dan permintaan sesi BK dari siswa. Tugas dan program otomatis muncul di Kabar siswa. |
| **Tim & pengaturan** | Undang staf per peran (wali kelas, Guru BK, petugas pemulihan akun) dan kebijakan cara masuk siswa per jenjang. Khusus admin. |

Sekolah baru mendaftar lewat `/portal` (pilih **Daftarkan sekolah**), lalu diverifikasi sebelum bisa membuat akun siswa. Staf yang punya kode undangan bergabung lewat **Punya kode staf?**.

### 3. Web pemerintah (SAVORA Protect)

Untuk pemerintah daerah. Tujuannya satu: **menentukan sekolah mana yang perlu sosialisasi lebih dulu**. Pemerintah tidak menerima laporan, tidak membuka kasus, dan tidak melihat isi laporan atau identitas siapa pun. Yang tampil hanya jumlah.

| Menu | Isi |
|---|---|
| **Beranda** | Tiga kartu (SD, SMP, SMA): total laporan per jenjang dan tiga sekolah dengan laporan terbanyak. |
| **Sosialisasi** | Pilih jenjang, lalu lihat urutan sekolah dari laporan terbanyak. Per sekolah: jumlah laporan, laporan 30 hari terakhir, yang masih ditangani, yang butuh bantuan segera, jenis laporan terbanyak, dan saran (**Sosialisasi segera**, **Jadwalkan**, **Belum perlu**). |
| **Verifikasi sekolah** | Hanya untuk akun verifikator: menyetujui pendaftaran sekolah baru. |

Setiap halaman menegaskan bahwa jumlah laporan bukan bukti kesalahan sekolah, supaya data dipakai untuk pencegahan, bukan untuk menghakimi.

---

## Alur perlindungan anak

```
Pelajar melapor ──▶ Sekolah menindaklanjuti ──▶ Pelajar melihat status
       │                     │
       │                     └─ (jika staf sekolah terlibat: peninjau independen)
       ▼
Jumlah laporan per sekolah ──▶ Pemerintah memilih sekolah untuk sosialisasi
```

1. **Pelajar** mengirim laporan dan mendapat nomor referensi. Identitasnya tidak tampil ke publik.
2. **Tim penerimaan** memilih jalur: sekolah, atau peninjau independen bila staf sekolah terlibat.
3. **Sekolah** menilai risiko, mencatat tindak lanjut, dan mengirim pesan ke pelajar. Catatan internal tidak pernah terlihat pelajar.
4. **Pemerintah** hanya membaca jumlah laporan per sekolah untuk merencanakan sosialisasi.

Cerita di Safe Space ditinjau moderator manusia sebelum tampil, dan moderator tidak melihat identitas penulis.

## Keunggulan

- **Satu akun dari SD sampai SMA.** Tampilan, bahasa, materi, dan fitur menyesuaikan jenjang; akun tetap sama saat naik jenjang.
- **Pencegahan dan penanganan dalam satu tempat.** Edukasi, jalur lapor, tindak lanjut sekolah, dan sosialisasi berbasis data.
- **Privacy by design.** Tabel sensitif tidak bisa dibaca langsung dari browser. Setiap aksi dicek di server dan oleh Row Level Security. Pemerintah hanya menerima angka.
- **Akses inklusif.** Kode sekolah tidak wajib; pelajar tetap bisa belajar dan mencari bantuan meski sekolahnya belum terhubung.
- **Ramah semua pengguna.** HTML semantik, navigasi keyboard, kontras cukup, dan menghormati pengaturan kurangi gerakan.

---

## Teknologi

| Lapisan | Teknologi |
|---|---|
| Frontend dan backend | Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript strict |
| Tampilan | Tailwind CSS 4 dan CSS Modules, ikon Lucide, font Fontsource |
| Database dan auth | Supabase: PostgreSQL, Auth (email dan Google), Row Level Security, fungsi `SECURITY DEFINER` di schema `private` |
| Notifikasi | Web Push (VAPID) dan service worker |
| Pengujian | Vitest (unit), Playwright (end-to-end), tes SQL yang selalu di-rollback |
| Hosting | Vercel, deploy otomatis dari GitHub |

Dibuat dari nol tanpa template dan tanpa website builder. Ikon dan font berasal dari pustaka open source.

## Struktur repository

```
app/                 halaman (App Router): /sd, /smp, /sma, /sekolah, /pemerintah, /portal
components/          komponen per area: student-app, school, government, protection, landing
lib/                 logika bersama: auth, protection, learning, supabase
supabase/migrations/ skema database berurutan (tabel, RLS, fungsi, materi belajar)
supabase/tests/      tes SQL untuk hak akses dan alur kasus
scripts/             skrip data demo fiktif dan pemeriksaan
tests/               tes unit (Vitest) dan tests/e2e (Playwright)
docs/                dokumentasi teknis
```

## Menjalankan secara lokal

Butuh Node.js 24 dan proyek Supabase sendiri (jangan memakai database produksi).

```sh
npm ci
cp .env.example .env.local   # isi nilainya; file ini tidak di-commit
npx supabase db push         # terapkan migrasi ke proyek Supabase kamu
npm run dev                  # http://localhost:3000
```

Variabel lingkungan ada di [.env.example](.env.example): URL dan kunci Supabase, `SAVORA_AUTH_SECRET`, OAuth Google, dan kunci VAPID.

## Pengujian

```sh
npm run lint
npm run typecheck
npm run test          # Vitest
npm run test:e2e      # Playwright, butuh akun demo di .env.demo.local
npm run build
```

Tes yang menulis ke database demo hanya jalan dengan `RUN_WRITE_TESTS=1`. Tes SQL di `supabase/tests/` selalu diakhiri `rollback`, jadi tidak meninggalkan data.

## Penggunaan AI

Tim memakai asisten AI (Claude) sebagai alat bantu pengembangan: membantu menulis dan merapikan kode, menyusun tes, dan memeriksa dokumentasi. Ide, alur produk, desain, dan keputusan akhir berasal dari tim. Setiap perubahan ditinjau, diuji (lint, typecheck, unit, E2E, tes SQL), dan dapat dijelaskan oleh tim. Aplikasi SAVORA sendiri tidak memakai AI: penilaian kuis, tanding, dan rank dihitung oleh server, dan cerita serta laporan ditinjau manusia.

## Dokumentasi

- [Akses untuk juri](docs/akses-juri.md)
- [Panduan demo](docs/demo-guide.md)
- [Arsitektur](docs/architecture.md)
- [Alur perlindungan](docs/protection-workflow.md)
- [Hak akses](docs/permissions.md)
- [Safeguarding](docs/safeguarding.md)
- [Kebutuhan produk](docs/prd.md)
