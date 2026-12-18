# Panduan demo

Aplikasi: https://savora-id.vercel.app. Semua akun dan kasus di proyek demo fiktif.

## Tanpa akun

- `/tentang`: penjelasan singkat SAVORA.
- `/sd/belajar`: contoh latihan SD yang bisa dicoba tanpa masuk.
- `/bantuan` dan `/sd/bantuan`: panduan mencari bantuan.

## Pelajar

1. Masuk dari `/masuk`. Pelajar SMP dan SMA bisa mendaftar sendiri dengan Google di `/daftar`.
2. Coba belajar dan latihan sampai XP bertambah, lalu lihat progres atau prestasi.
   Buka Tanding (SD: Prestasi › Rank › Tanding sekarang; SMP/SMA: Progres › Tanding sekarang), tantang pemain, jawab 5 soal, lalu lihat poin dan tier di papan Sekolah/Kota/Provinsi/Nasional. Lawan adalah pemain contoh fiktif dari `scripts/seed-duel-demo.sql`; jalankan ulang skrip itu bila tanding terbuka habis.
3. Buat laporan fiktif dari menu Lapor, lalu buka laporan itu untuk melihat statusnya.

## Sekolah

1. Masuk dari `/portal` dengan akun staf sekolah (wajib MFA).
2. **Laporan kasus**: buka kasus, ubah status, isi penilaian risiko, dan tulis catatan. Kasus tidak dirujuk ke pemerintah.

## Pemerintah

1. Masuk dari `/portal` dengan akun petugas atau supervisor pemerintah.
2. **Beranda** (`/pemerintah/dashboard`): jumlah laporan dan tiga sekolah prioritas untuk SD, SMP, dan SMA.
3. **Sosialisasi** (`/pemerintah/sosialisasi`): pilih jenjang, lalu lihat urutan sekolah dari laporan terbanyak beserta saran sosialisasi.
4. Pemerintah hanya melihat jumlah. Isi laporan, identitas pelapor, dan rujukan tidak ada di web pemerintah. Data contoh ditambahkan lewat `scripts/seed-outreach-demo.sql`.

Kata sandi akun demo tidak disimpan di repositori.

### Kode verifikasi dua langkah

Akun staf sekolah wajib memakai kode 6 angka dari aplikasi autentikator. Untuk akun demo Guru BK, kodenya bisa dibuat dari kunci di `.env.demo.local`:

```bash
npm run demo:kode
```

Kode berganti setiap 30 detik. Cara lain: masukkan kunci `DEMO_GURU_BK_TOTP_SECRET` ke Google Authenticator lewat **Masukkan kunci penyiapan** (jenis berbasis waktu).

Akun staf lain yang belum punya autentikator diminta memindai kode QR saat pertama membuka data yang dilindungi, misalnya supervisor saat membuka **Verifikasi sekolah**.
