# SAVORA

**Safe to Learn. Brave to Speak. Ready to Rise.**
Membangun Generasi Indonesia yang Cerdas, Berdaya, dan Terlindungi.

SAVORA adalah *Integrated Student Digital Wellbeing Ecosystem*: satu platform yang menyatukan belajar, pengembangan diri, kesejahteraan digital, komunitas yang dimoderasi, dan perlindungan anak untuk pelajar SD, SMP, dan SMA. Sekolah dan lembaga perlindungan anak ikut terhubung di platform yang sama.

| | |
|---|---|
| Aplikasi | https://savora-id.vercel.app |
| Lomba | Web Application Techcomfest 2027 |
| Sub-tema | Sub-Tema 3: Smart Lifestyle & Digital Wellbeing |
| SDG utama | SDG 3: Good Health and Well-being |
| SDG pendukung | SDG 4: Quality Education, SDG 16: Peace, Justice and Strong Institutions |
| Konsep | One App, One Account, Multiple Experiences |
| Maskot | Asha |

> Ini prototipe. Seluruh akun, sekolah, lembaga, dan kasus di dalamnya fiktif. Jangan masukkan data pribadi atau laporan sungguhan. SAVORA bukan layanan darurat dan tidak berafiliasi dengan lembaga resmi mana pun.

## Cara mengakses

SAVORA dibuka lewat satu alamat web, dengan pintu masuk berbeda untuk tiap jenis pengguna:

| Bagian | Untuk siapa | Alamat |
|---|---|---|
| Website umum | Siapa saja: kenal SAVORA, panduan bantuan, contoh latihan | https://savora-id.vercel.app/beranda |
| Aplikasi pelajar (Play, Connect, Rise) | Pelajar SD, SMP, SMA | https://savora-id.vercel.app/masuk |
| Portal sekolah (SAVORA School) | Guru BK, admin sekolah | https://savora-id.vercel.app/portal → `/sekolah/dashboard` |
| Portal pemerintah (SAVORA Protect) | Petugas dan supervisor Pusat Perlindungan | https://savora-id.vercel.app/portal → `/pemerintah/dashboard` |

Pelajar bisa mendaftar sendiri dengan akun Google di `/daftar`, atau memakai akun dari sekolah lewat kode aktivasi. Sekolah dan pemerintah masuk lewat pintu yang sama (`/portal`). Setelah masuk, sistem membuka portal sesuai penugasan akun tersebut di database. Akun staf wajib memakai MFA, jadi alur kedua portal ini diperlihatkan lengkap di video demo.

## Latar belakang

Teknologi mengubah cara anak belajar dan bergaul, tetapi juga membawa tantangan baru: tekanan akademik, perundungan dan perundungan siber, interaksi digital yang tidak sehat, sulit menemukan tempat bercerita, dan bingung menentukan masa depan.

Selama ini platform belajar, dukungan emosional, dan sistem perlindungan anak berjalan sendiri-sendiri. Anak harus berpindah-pindah tempat, dan sering tidak tahu harus ke mana ketika butuh bantuan. Di sisi lain, laporan yang sampai ke sekolah sering dicatat di kertas atau chat pribadi. Ketika lembaga pemerintah perlu dilibatkan, tidak ada yang tahu kasusnya sudah sampai di mana.

## Filosofi: Safe, Voice, Rise

- **Safe: aman untuk bertumbuh.** Edukasi keamanan diri dan digital, komunitas yang dimoderasi, dan privasi sejak rancangan.
- **Voice: berani bersuara.** Safe Space untuk bercerita dan jalur pelaporan rahasia yang menjaga identitas pelapor.
- **Rise: bangkit dan meraih masa depan.** Belajar interaktif, latihan soal, XP dan peringkat, eksplorasi minat, dan rencana kampus serta karier.

Keberhasilan SAVORA tidak diukur dari lamanya anak berada di aplikasi, tetapi dari seberapa banyak ia terbantu untuk belajar, berkembang, dan menemukan dukungan.

## Satu ekosistem, lima pengalaman

| Pengalaman | Untuk | Yang sudah tersedia di prototipe |
|---|---|---|
| **SAVORA Play**: *Learn, Play, and Explore* | SD kelas 1–6 | Materi dan kuis per kelas, permainan edukatif (Aman atau Tidak, Kuis Kilat), XP dan prestasi, edukasi keamanan diri dan anti-perundungan, bantuan dengan bahasa sederhana, lapor, ditemani Asha |
| **SAVORA Connect**: *Connect, Discover, and Grow* | SMP kelas 7–9 | Materi dan latihan per mapel, XP dan peringkat, progres belajar, komunitas belajar yang dimoderasi, Safe Space, lapor, orang tepercaya |
| **SAVORA Rise**: *Achieve, Lead, and Shape Your Future* | SMA kelas 10–12 | Materi dan latihan SMA, refleksi minat, jelajah jurusan dan karier, rencana masa depan (kampus dan beasiswa), komunitas, Safe Space, lapor |
| **SAVORA School**: *Educate, Support, and Protect* | Guru BK dan admin sekolah | Laporan kasus (status, risiko, catatan), rujukan ke Pusat Perlindungan, riwayat koordinasi, akun siswa (impor `.xlsx`, kode aktivasi, kartu QR SD), program, tugas, dan layanan BK, tim dan pengaturan |
| **SAVORA Protect**: *Respond, Coordinate, and Safeguard* | Pusat Perlindungan anak | Rujukan dari sekolah, triase dan penugasan petugas (supervisor), status, penilaian risiko, catatan internal, permintaan informasi kepada pelapor, riwayat koordinasi |

Selain itu ada moderator yang meninjau cerita Safe Space tanpa melihat identitas penulis.

**Masih dalam rencana:** SAVORA League dan Academic League (kompetisi akademik opsional), serta analisis tren agregat untuk lembaga perlindungan anak.

## Alur perlindungan anak

1. **Pelajar** membuat laporan dari aplikasinya. Pelapor tidak tampil ke publik dan bisa memantau status laporannya sendiri.
2. **Sekolah** menerima kasus, menilai risiko, mencatat tindak lanjut, dan bila perlu merujuk kasus ke Pusat Perlindungan. Jika sekolah sendiri terlibat, laporan bisa diarahkan ke peninjau independen.
3. **Pemerintah** menerima rujukan. Supervisor menugaskan petugas. Petugas memperbarui status, menilai risiko, meminta informasi dari pelapor, dan menulis catatan.
4. Sekolah dan pemerintah melihat **riwayat koordinasi** yang sama: siapa mengubah apa dan kapan. Pelapor hanya melihat status dan pesan yang ditujukan kepadanya.

## Keunggulan

- **One App, One Account, Multiple Experiences.** Satu akun dari SD sampai SMA. Tampilan, bahasa, materi, dan fitur menyesuaikan jenjang, dan akun tetap sama saat naik kelas atau pindah jenjang.
- **Age-adaptive.** SD, SMP, dan SMA punya tampilan dan bahasa masing-masing. Safe Space hanya untuk SMP dan SMA.
- **Pencegahan sekaligus penanganan.** Edukasi untuk mencegah masalah, dan jalur lapor sampai rujukan ketika masalah terjadi.
- **Akses inklusif.** Kode sekolah tidak wajib. Pelajar tetap bisa belajar dan mencari bantuan meskipun sekolahnya belum terhubung.
- **Privacy by design.** Hak akses ditentukan oleh penugasan di database, bukan oleh pilihan peran di layar. Tabel sensitif tidak bisa diakses langsung dari browser. Moderator tidak melihat identitas penulis, dan pelapor tidak melihat catatan internal.

## Teknologi

- **Next.js 16** (App Router, Server Components, Server Actions), **React 19**, **TypeScript** strict
- **Tailwind CSS 4** dan CSS Modules
- **Supabase**: PostgreSQL, Auth, Row Level Security, fungsi RPC `SECURITY DEFINER` di schema `private`
- **Vitest** dan **Playwright** untuk pengujian
- Hosting di **Vercel**

## Struktur folder

```
app/                 halaman (App Router); /pemerintah, /sekolah lewat (workspace)/[role], /sd, /smp, /sma
components/          komponen per area: government, school, protection, student-app, ...
lib/                 logika bersama: auth, protection, learning, supabase
supabase/migrations/ skema database berurutan (RLS, fungsi, data materi)
supabase/tests/      tes SQL yang selalu di-rollback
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

Variabel lingkungan ada di [.env.example](.env.example): URL dan kunci Supabase, `SAVORA_AUTH_SECRET`, OAuth Google, dan kunci VAPID untuk notifikasi.

## Pengujian

```sh
npm run lint
npm run typecheck
npm run test          # Vitest
npm run test:e2e      # Playwright, butuh akun demo di .env.demo.local
npm run build
```

Tes yang menulis ke database demo hanya jalan dengan `RUN_WRITE_TESTS=1`. Tes SQL di `supabase/tests/` dijalankan ke proyek demo dan selalu di-rollback.

## Dokumentasi

- [Arsitektur](docs/architecture.md)
- [Alur perlindungan](docs/protection-workflow.md)
- [Hak akses](docs/permissions.md)
- [Safeguarding](docs/safeguarding.md)
- [Kebutuhan produk](docs/prd.md)
