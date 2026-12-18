# SAVORA

Aplikasi web untuk belajar dan perlindungan anak di sekolah. Pelajar SD, SMP, dan SMA belajar dan bisa melapor dengan aman. Sekolah menangani laporan itu, lalu merujuknya ke Pusat Perlindungan milik pemerintah daerah bila perlu. Semua pihak melihat status dan riwayat kasus yang sama.

**Aplikasi:** https://savora-id.vercel.app
**Lomba:** Web Application Techcomfest 2027, Sub-Tema 1: Smart Governance & Public Service (SDG 16: Peace, Justice, and Strong Institutions)

> Ini prototipe. Seluruh akun, sekolah, lembaga, dan kasus di dalamnya fiktif. Jangan masukkan data pribadi atau laporan sungguhan. SAVORA bukan layanan darurat.

## Cara mengakses

SAVORA terdiri dari tiga bagian dalam satu aplikasi web:

| Bagian | Untuk siapa | Alamat |
|---|---|---|
| Website umum | Siapa saja: kenal SAVORA, panduan bantuan, contoh latihan | https://savora-id.vercel.app/beranda |
| Aplikasi pelajar | Pelajar SD, SMP, SMA | https://savora-id.vercel.app/masuk |
| Portal sekolah | Guru BK, admin sekolah | https://savora-id.vercel.app/portal → `/sekolah/dashboard` |
| Portal pemerintah | Petugas dan supervisor Pusat Perlindungan | https://savora-id.vercel.app/portal → `/pemerintah/dashboard` |

Sekolah dan pemerintah masuk lewat pintu yang sama (`/portal`). Setelah masuk, sistem membuka portal sesuai penugasan akun tersebut di database. Akun staf wajib memakai MFA, jadi alur kedua portal ini diperlihatkan lengkap di video demo.

## Masalah

Kasus perundungan dan kekerasan pada anak sering tidak sampai ke pihak yang bisa menanganinya. Anak takut melapor. Laporan ke sekolah dicatat di kertas atau di chat pribadi guru BK. Ketika sekolah perlu melibatkan lembaga pemerintah, prosesnya lewat surat atau telepon, sehingga tidak ada yang tahu kasus itu sudah sampai di mana dan siapa yang sedang menanganinya.

## Solusi

SAVORA menyatukan alur itu di satu tempat:

1. **Pelajar** membuat laporan dari aplikasinya. Pelapor tidak tampil ke publik, dan pelapor bisa memantau status laporannya sendiri.
2. **Sekolah** (guru BK atau admin) menerima kasus, menilai risiko, mencatat tindak lanjut, dan bila perlu merujuk kasus ke Pusat Perlindungan.
3. **Pemerintah** (Pusat Perlindungan) menerima rujukan. Supervisor menugaskan petugas. Petugas memperbarui status, menilai risiko, meminta informasi dari pelapor, dan menulis catatan.
4. Sekolah dan pemerintah melihat **riwayat koordinasi** yang sama, berisi siapa yang mengubah apa dan kapan. Ini yang membuat penanganan transparan dan bisa dipertanggungjawabkan.

Hak akses ditentukan oleh penugasan di database, bukan oleh pilihan peran di layar. Petugas hanya melihat rujukan yang ditugaskan kepadanya.

## Fitur

| Pengguna | Fitur |
|---|---|
| Pelajar SD | Materi per kelas (1–6), kuis, permainan "aman atau tidak", XP dan prestasi, bantuan dengan bahasa sederhana, lapor |
| Pelajar SMP | Belajar per mapel, latihan, progres dan peringkat, komunitas belajar, Safe Space (cerita dimoderasi), lapor, orang tepercaya |
| Pelajar SMA | Belajar, eksplorasi minat dan rencana karier, komunitas, Safe Space, lapor |
| Sekolah | Beranda, laporan kasus (status, risiko, catatan, rujukan), siswa & akun (impor `.xlsx`, kode aktivasi, kartu QR SD), program dan tugas BK, tim & pengaturan |
| Pemerintah | Beranda, rujukan dari sekolah, detail rujukan dengan riwayat koordinasi, triase dan penugasan petugas (supervisor) |
| Moderator | Antrean cerita Safe Space tanpa identitas penulis |

Fitur lain: masuk dengan Google atau nama pengguna, PIN untuk SD di perangkat terdaftar, MFA (TOTP) wajib untuk staf, notifikasi Kabar, dan aplikasi yang bisa dipasang (PWA).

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
