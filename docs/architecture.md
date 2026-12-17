# Arsitektur

## Status saat ini
Fondasi Next.js App Router, halaman publik, empat latihan lokal, autentikasi Supabase, dan kerangka ruang akun lima peran tersedia. Otorisasi server memeriksa sesi dan fungsi peran tepercaya; pengujian memakai mock dan migrasi belum dieksekusi pada Supabase. Dashboard hanya berisi status kosong, bukan fitur kasus. Akses database untuk konten dan kasus sensitif sengaja dinonaktifkan. Jangan menggunakan prototipe untuk kasus nyata.

## Rancangan bertahap
Gunakan Supabase Auth untuk identitas; informasi peran dan penugasan disimpan pada tabel yang tidak dapat diubah pengguna biasa. Server memvalidasi input dan akses; RLS adalah batas tambahan, bukan pengganti pemeriksaan aplikasi. Isolasi data demonstrasi dari layanan nyata. Pisahkan identitas privat, konten komunitas, dan kasus.

Alur inti yang harus teruji sebelum dibuka: pengguna demo membuat laporan fiktif, intake tepercaya memilih jalur aman, petugas yang ditugaskan memperbarui kasus, rujukan ditugaskan secara terbatas, dan pelapor hanya melihat pembaruan yang disetujui. Moderasi cerita dan respons harus terjadi sebelum publikasi. Jangan membangun tampilan yang memberi kesan alur tersebut sudah aktif sebelum implementasi dan pengujiannya tersedia.
