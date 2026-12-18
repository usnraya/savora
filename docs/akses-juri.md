# Akses untuk juri

Semua data di SAVORA fiktif. Akun demo, kata sandi, dan kunci verifikasi **tidak** disimpan di GitHub karena repository publik. Akun demo ada di **catatan formulir pengumpulan Techcomfest**.

**Cara paling mudah:** buka **link juri** di berkas akses (folder Google Drive pengumpulan). Halaman itu berisi tombol *Masuk sebagai Siswa SD / SMP / SMA / Web sekolah / Web pemerintah*. Satu klik langsung masuk, tanpa kata sandi dan tanpa kode verifikasi. Link berisi token rahasia; tanpa token halaman itu tidak ada.

Cara manual (cadangan):

| Web | Tautan | Cara masuk |
|---|---|---|
| Aplikasi pelajar | https://savora-id.vercel.app/masuk | Akun demo SD, SMP, atau SMA. Cara lain: daftar sendiri dengan Google di `/daftar` (SMP/SMA) |
| Web sekolah | https://savora-id.vercel.app/portal | Akun demo Guru BK + kode verifikasi 6 angka |
| Web pemerintah | https://savora-id.vercel.app/portal | Akun demo petugas pemerintah |

Tanpa akun pun bisa dicoba: `/tentang`, `/sd/belajar` (latihan SD), dan `/bantuan`.

## 1. Aplikasi pelajar (SD, SMP, SMA)

1. Buka `/masuk`, pilih jenjang, isi **Nama pengguna** dan **PIN atau kata sandi** dari catatan.
2. Coba: Belajar (materi dan kuis), **Tanding** (SD: Prestasi › Rank › Tanding sekarang; SMP/SMA: Progres › Tanding sekarang), papan peringkat Sekolah/Kota/Provinsi/Nasional, Lapor (laporan fiktif), dan Kabar.
3. Lawan tanding adalah pemain contoh fiktif, jadi hasil langsung muncul.

## 2. Web sekolah (Guru BK)

1. Buka `/portal`, isi email dan kata sandi Guru BK dari catatan.
2. Bila diminta **kode verifikasi**, buka Google Authenticator atau aplikasi autentikator lain › **Tambah kode** › **Masukkan kunci penyiapan** › tempel kunci dari catatan (jenis: berbasis waktu). Masukkan 6 angka yang muncul. Kode berganti tiap 30 detik.
3. Coba: **Laporan kasus** (ubah status, penilaian risiko, catatan, pesan untuk pelajar), **Siswa & akun** (tambah siswa, impor, kode aktivasi), **Program, tugas & BK**.

## 3. Web pemerintah

1. Buka `/portal`, isi email dan kata sandi petugas pemerintah dari catatan. Tidak perlu kode verifikasi.
2. Coba: **Beranda** (sekolah prioritas per jenjang) dan **Sosialisasi** (urutan sekolah dari laporan terbanyak). Pemerintah hanya melihat jumlah, tanpa isi laporan atau identitas pelapor.

## Bila ada kendala

- "Sudah banyak percobaan masuk": batas keamanan setelah beberapa kali salah kata sandi. Tunggu sekitar 15 menit, atau pakai akun jenjang lain.
- Data yang juri buat (laporan, cerita, tanding) tersimpan di database demo dan hanya berisi data fiktif. Mohon tidak memasukkan data pribadi sungguhan.
