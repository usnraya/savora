# Matriks kewenangan yang direncanakan

Persyaratan berikut belum diverifikasi pada database. Fondasi otorisasi lima jenis akun memeriksa pengguna melalui Supabase dan membaca peran dari fungsi database berbasis data privat tepercaya. Tes aplikasi menggunakan mock; migrasi dan izin efektif belum diuji pada Supabase. Hak peran tidak memberikan akses otomatis ke kasus atau institusi.

| Subjek | Akses yang diharapkan | Larangan |
| --- | --- | --- |
| Pelajar | Profil dan kemajuan sendiri; laporan dan pembaruan kasus sendiri; konten yang disetujui sesuai usia dan jenjang | Identitas privat pelajar lain, catatan internal, data moderasi atau kasus pihak lain |
| Petugas sekolah | Kasus yang secara eksplisit ditugaskan dalam cakupan institusinya | Rujukan independen yang tidak ditugaskan, kasus institusi lain, pemetaan identitas Safe Space |
| Petugas pemerintah demo | Rujukan dan kasus yang ditugaskan; agregat yang sah | Akses otomatis seluruh siswa atau seluruh kasus |
| Moderator | Konten yang ditugaskan untuk moderasi | Catatan kasus dan identitas privat yang tidak diperlukan |

Perubahan hak memerlukan aktor tepercaya. Pemilihan peran saat pendaftaran tidak memberikan hak akses. Pengujian akses harus menggunakan sesi pengguna berbeda, termasuk lintas institusi, tanpa service role; uji juga fungsi, tampilan, storage, dan kolom sensitif.

## Tes otorisasi peran

`supabase/tests/role_authorization.sql` menyediakan fixture fiktif dalam transaksi yang diakhiri `rollback`. Tes mencakup lima pengalaman, batas jenjang, peran gabungan, profil atau keanggotaan yang tidak lengkap, peran independen, penolakan anonim, metadata yang mengklaim hak institusi, dan penolakan penugasan institusi oleh klien. Fixture disiapkan oleh pengguna database berhak istimewa; pemeriksaan akses dijalankan sebagai `anon` dan `authenticated`.

**Belum dijalankan:** tidak ada eksekusi database atau verifikasi izin efektif. Setelah semua migrasi sampai `20261214000004_role_authorization.sql` diterapkan, jalankan hanya pada Supabase lokal sementara yang dapat dibuang, sebagai pengguna database berhak istimewa, menggunakan koneksi yang sudah diverifikasi menuju instance lokal, sebagaimana dijelaskan dalam local-database-testing.md. Jangan gunakan database produksi. Tes ini tidak memverifikasi akses kasus, isolasi institusi, storage, atau integrasi aplikasi.
