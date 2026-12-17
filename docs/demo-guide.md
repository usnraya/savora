# Panduan demonstrasi — prototipe lokal

Gunakan hanya contoh fiktif. Jangan masukkan data pribadi atau laporan nyata. Ini bukan layanan bantuan atau respons darurat; tidak ada dukungan institusi nyata yang tersirat.

## Alur publik

1. Jalankan aplikasi sesuai [panduan lokal](deployment.md), lalu buka http://localhost:3000.
2. Buka `/sd`, lalu `/sd/belajar` untuk materi dan latihan keamanan informasi kelas 6. Coba pilihan jawaban tanpa memasukkan informasi pribadi.
3. Buka `/sd/belajar/matematika` untuk matematika, `/sd/belajar/bahasa-indonesia` untuk ide pokok, dan `/sd/belajar/pertemanan` untuk edukasi anti-perundungan kelas 6. Jawaban dan hasil latihan hanya ada di halaman dan hilang saat dimuat ulang; tidak ada penyimpanan atau XP.
4. Buka `/bantuan` atau `/sd/bantuan` untuk panduan mencari bantuan. Halaman ini bukan formulir laporan dan tidak menghubungi petugas.

## Autentikasi opsional

Akun demo fiktif dibuat operator dengan `node scripts/seed-demo.mjs` lalu SQL hasilnya dijalankan pada proyek Supabase demo; kata sandi acak tersimpan hanya di `.env.demo.local` (tidak di-commit). Jangan tampilkan kata sandi saat demo. Setelah itu operator menyalakan `demo_mode` (`private.application_settings`). Penugasan petugas ke kasus dilakukan operator dengan `private.assign_case(case_id, user_id)` lewat SQL; `node scripts/verify-workflow.mjs a|b|c` menjalankan alur lengkap (a, tugaskan, b, c).

Alur laporan, moderasi, penanganan kasus, rujukan, dan linimasa pelajar telah diuji dengan akun fiktif (lihat [testing.md](testing.md)). Itu bukan bukti kesiapan produksi: tidak ada proses safeguarding, moderator, atau lembaga nyata, dan XP serta dashboard institusi belum berfungsi.
