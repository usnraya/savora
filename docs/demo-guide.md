# Panduan demo

Aplikasi: https://savora-id.vercel.app. Semua akun dan kasus di proyek demo fiktif.

## Tanpa akun

- `/tentang`: penjelasan singkat SAVORA.
- `/sd/belajar`: contoh latihan SD yang bisa dicoba tanpa masuk.
- `/bantuan` dan `/sd/bantuan`: panduan mencari bantuan.

## Pelajar

1. Masuk dari `/masuk`. Pelajar SMP dan SMA bisa mendaftar sendiri dengan Google di `/daftar`.
2. Coba belajar dan latihan sampai XP bertambah, lalu lihat progres atau prestasi.
3. Buat laporan fiktif dari menu Lapor, lalu buka laporan itu untuk melihat statusnya.

## Sekolah

1. Masuk dari `/portal` dengan akun staf sekolah (wajib MFA).
2. **Laporan kasus**: buka kasus, ubah status, isi penilaian risiko, tulis catatan, lalu rujuk ke Pusat Perlindungan.
3. Setelah dirujuk, tab Dirujuk menampilkan apakah sudah ada petugas pemerintah yang menangani.

## Pemerintah

1. Masuk dari `/portal` dengan akun petugas atau supervisor Pusat Perlindungan.
2. **Beranda** (`/pemerintah/dashboard`): ringkasan rujukan dan yang perlu perhatian.
3. **Rujukan** (`/pemerintah/kasus`): buka satu rujukan, lalu perbarui status, nilai risiko, minta informasi dari pelapor, atau tulis catatan.
4. **Triase** (`/pemerintah/triase`, hanya supervisor): tugaskan petugas untuk rujukan baru.
5. Buka kasus yang sama dari akun sekolah. Perubahan dari pemerintah muncul di bagian **Riwayat koordinasi**.

Kata sandi akun demo tidak disimpan di repositori.

### Kode verifikasi dua langkah

Akun staf sekolah wajib memakai kode 6 angka dari aplikasi autentikator. Untuk akun demo Guru BK, kodenya bisa dibuat dari kunci di `.env.demo.local`:

```bash
npm run demo:kode
```

Kode berganti setiap 30 detik. Cara lain: masukkan kunci `DEMO_GURU_BK_TOTP_SECRET` ke Google Authenticator lewat **Masukkan kunci penyiapan** (jenis berbasis waktu).

Akun staf lain yang belum punya autentikator diminta memindai kode QR saat pertama membuka data yang dilindungi, misalnya supervisor saat membuka **Verifikasi sekolah**.
