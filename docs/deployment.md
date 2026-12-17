# Konfigurasi lokal dan deployment

Aplikasi belum siap untuk deployment publik atau menerima data pelajar. Gunakan hanya data fiktif dan jangan hubungkan ke database produksi. Tidak ada deployment yang telah diverifikasi.

## Lokal tanpa autentikasi

Pasang Node.js 20.9.0 atau lebih baru dan npm. Di direktori proyek jalankan `npm ci` lalu `npm run dev`, dan buka http://localhost:3000. Halaman publik dan latihan tidak memerlukan file environment atau Supabase. Dengan konfigurasi Supabase kosong, `/akun` menampilkan layanan belum dikonfigurasi dan percobaan masuk gagal.

## Autentikasi opsional

1. Siapkan proyek Supabase nonproduksi yang terisolasi, dengan autentikasi email/kata sandi aktif. Buat akun **fiktif** secara terpisah melalui administrasi Supabase; aplikasi tidak menyediakan pendaftaran atau akun demo otomatis. Patuhi pengaturan konfirmasi email proyek tersebut.
2. Salin `.env.example` menjadi `.env.local`. Isi `NEXT_PUBLIC_SUPABASE_URL` dengan URL proyek dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` dengan kunci publik anon proyek tersebut. Nilai `NEXT_PUBLIC_` dikirim ke browser: jangan gunakan service role atau rahasia sebagai nilainya. Jangan membagikan `.env.local` atau menyimpannya di repositori.
3. Biarkan `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_APP_URL`, dan `DEMO_MODE` kosong untuk alur ini; implementasi auth saat ini tidak membacanya. `DEMO_MODE` bukan pengaman yang membatasi data nyata.
4. Mulai ulang server setelah mengubah environment. Di `/login`, gunakan kredensial akun fiktif. Jika berhasil, aplikasi mengarahkan ke `/akun`; tombol keluar mencoba mengakhiri sesi lokal. Kegagalan masuk atau keluar kembali ke `/login` dengan pesan umum. Tanpa sesi, `/akun` mengarahkan ke `/login` jika Supabase dikonfigurasi.

Alur ini belum diuji terhadap layanan Supabase nyata; konfigurasi yang benar bukan jaminan keberhasilan atau keamanan. Login bukan otorisasi peran, dan tidak memberikan akses institusi. Jangan menaruh kredensial nyata dalam dokumentasi, tangkapan layar, atau output tes.

## Sebelum deployment

Diperlukan implementasi dan pengujian alur inti, RLS dengan identitas dan institusi terpisah, tinjauan keamanan dan keselamatan anak, kontrol data nyata, mekanisme respons profesional, serta otorisasi institusi. Migrasi dan tes SQL/RLS belum dijalankan atau diverifikasi; jangan menganggapnya siap hanya karena berkas tersedia. Tes historis `supabase/tests/protection.sql` tidak sesuai lockdown. Lihat [pengujian](testing.md) dan [tinjauan keamanan](security-review.md).
