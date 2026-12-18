# Matriks kewenangan

Setiap jenis akun diperiksa lewat Supabase, dan perannya dibaca dari fungsi database yang bersumber dari data privat tepercaya. Memiliki peran tidak otomatis memberi akses ke kasus atau institusi; akses kasus selalu lewat penugasan.

| Subjek | Akses yang diharapkan | Larangan |
| --- | --- | --- |
| Pelajar | Profil dan kemajuan sendiri; laporan dan pembaruan kasus sendiri; konten yang disetujui sesuai usia dan jenjang | Identitas privat pelajar lain, catatan internal, data moderasi atau kasus pihak lain |
| Petugas sekolah | Kasus yang secara eksplisit ditugaskan dalam cakupan institusinya | Rujukan independen yang tidak ditugaskan, kasus institusi lain, pemetaan identitas Safe Space |
| Petugas pemerintah | Jumlah laporan per sekolah per jenjang (`gov_school_case_ranking`), tanpa isi laporan, pelapor, atau nomor kasus | Akses otomatis seluruh siswa atau seluruh kasus |
| Moderator | Konten yang ditugaskan untuk moderasi | Catatan kasus dan identitas privat yang tidak diperlukan |

Perubahan hak memerlukan aktor tepercaya. Pemilihan peran saat pendaftaran tidak memberikan hak akses. Pengujian akses harus menggunakan sesi pengguna berbeda, termasuk lintas institusi, tanpa service role; uji juga fungsi, tampilan, storage, dan kolom sensitif.

## Tes otorisasi peran

`supabase/tests/role_authorization.sql` menyediakan fixture fiktif dalam transaksi yang diakhiri `rollback`. Tes mencakup lima pengalaman, batas jenjang, peran gabungan, profil atau keanggotaan yang tidak lengkap, peran independen, penolakan anonim, metadata yang mengklaim hak institusi, dan penolakan penugasan institusi oleh klien. Fixture disiapkan oleh pengguna database berhak istimewa; pemeriksaan akses dijalankan sebagai `anon` dan `authenticated`.

Tes ini sudah dijalankan pada proyek Supabase demo dan lulus. Setiap tes SQL berjalan dalam satu transaksi yang diakhiri `rollback`, jadi tidak meninggalkan data. Akses kasus, rujukan, dan riwayat koordinasi diuji terpisah di `supabase/tests/protection_workflow.sql`.
