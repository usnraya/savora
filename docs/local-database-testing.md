# Pengujian database lokal

Migrasi dan tes SQL belum dijalankan. Supabase CLI tersedia secara lokal melalui `npx supabase`; Docker Desktop gagal dipasang dan PostgreSQL CLI belum tersedia pada PATH. Jangan gunakan proyek remote atau data produksi.

## Prasyarat

Siapkan Docker Desktop, Supabase CLI, dan klien PostgreSQL. Pastikan daemon Docker berjalan. Gunakan proyek Supabase lokal yang baru dan hanya berisi data fiktif. Inisialisasi konfigurasi lokal dengan `supabase init` jika belum ada, lalu jalankan `supabase start`. Periksa `supabase status` secara lokal; jangan membagikan kunci atau isi konfigurasi. Jangan menjalankan `supabase link`.

Sebelum menjalankan migrasi, verifikasi tujuan benar-benar instance lokal sekali pakai dan tinjau semua file migrasi. `supabase db reset --local` menghapus isi database Supabase lokal; **minta persetujuan eksplisit sebelum menjalankannya**. Jangan gunakan `--linked`, URL remote, atau kredensial produksi.

Jalankan `supabase/tests/lockdown.sql` dan `supabase/tests/assignment_foundation.sql` pada database lokal sekali pakai dengan `psql -X -v ON_ERROR_STOP=1` menggunakan koneksi lokal yang terverifikasi. Keduanya dirancang berakhir rollback, tetapi tetap harus ditinjau dahulu. `protection.sql` bersifat historis dan tidak sesuai dengan lockdown saat ini. Tes tambahan dengan sesi pengguna dan institusi berbeda tetap diperlukan; koneksi SQL istimewa saja bukan bukti keamanan RLS.

Fungsi sensitif harus tetap nonaktif sampai seluruh gerbang pada safety-release-checklist.md dipenuhi dan hasilnya ditinjau.
