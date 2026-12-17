# Prompt implementasi SAVORA v2

Gunakan dokumen ini bersama **SAVORA-v2.md** di proyek SAVORA. Seluruh instruksi di bawah ditujukan kepada pengembang atau asisten coding yang mengerjakan repositori.

## Tugas

Baca SAVORA-v2.md dan instruksi repositori. Implementasikan perubahan pada aplikasi yang sudah ada sampai alur utama dapat diuji dari awal sampai akhir. Pertahankan pekerjaan pengguna, identitas visual SAVORA, maskot perisai biru, dan fitur Play, Connect, serta Rise yang sudah berjalan. Gunakan bahasa Indonesia untuk antarmuka dan pesan kesalahan.

Periksa struktur proyek, framework, autentikasi, skema, migrasi, pengujian, dan komponen yang ada. Ringkas temuan serta rencana singkat, lalu kerjakan. Ikuti pola proyek. Jika ada dokumen versi lama, gunakan v2 untuk keputusan produk. Jangan mengganti seluruh stack atau menghapus data demi mempermudah migrasi.

## Hasil yang ingin dicapai

Siswa SMP bisa memilih Gmail pribadi tanpa harus meminta sekolah membuat email. Siswa SMA juga bisa memakai Google sekolah. Pada aktivasi pertama melalui Google, urutannya adalah **pilih Google → masukkan kode sekolah → konfirmasi tautan → masuk beranda**. Untuk identitas yang sudah terhubung, lewati kode. Akses ke sekolah tetap mengikuti data keanggotaan resmi.

## 1. Antarmuka dan navigasi

- Jadikan / sebagai pintu masuk aplikasi. Sesi valid langsung membuka beranda. Pengunjung lain melihat formulir masuk tanpa halaman promosi atau pilihan jenjang. Pindahkan halaman pengenalan ke /tentang dan pertahankan tautan lama yang relevan.
- Gunakan satu tombol **Masuk dengan Google**, kolom nama pengguna dan PIN atau kata sandi, tombol masuk, pindai kartu, aktivasi tanpa Google, pemulihan, bantuan, dan portal sekolah.
- Buat layar aktivasi Google yang menampilkan akun Google yang dipilih, ganti akun, kolom kode, lanjutkan, dan konfirmasi. Jangan meminta kode sebelum pemilihan Google untuk jalur ini.
- Tangani pembatalan Google, koneksi gagal, kode gagal, persetujuan tertunda, akun salah, perangkat baru, dan sesi kedaluwarsa. Cegah pengiriman ganda. Beri jalan kembali.
- Pertahankan gaya Play yang ceria, Connect yang ramah, Rise yang lebih dewasa. Uji lebar 360, 768, dan 1440 piksel. Gunakan menu samping di laptop dan navigasi bawah di HP. Pastikan fokus keyboard, label, kontras, serta pembesaran teks dapat digunakan.
- Sediakan Pasang SAVORA atau panduan pemasangan sesuai kemampuan browser. Aplikasi tetap dapat dipakai tanpa pemasangan. Jangan membuat tombol unduh palsu atau menyimpan data privat di cache PWA.

## 2. Data sekolah dan identitas

- Gunakan akun internal dengan ID stabil. Pisahkan identitas login, data siswa lokal, keanggotaan, kelas, sekolah, kebijakan login, undangan, persetujuan, perangkat, dan penugasan staf. Sesuaikan nama dengan skema proyek.
- Tambahkan migrasi kompatibel untuk data lama. Hindari penggabungan berdasarkan nama atau email. Buat aturan unik untuk identitas penyedia dan kode siswa per sekolah. Laporkan konflik untuk peninjauan.
- Sediakan admin sekolah terverifikasi dengan kewenangan terbatas pada sekolahnya. Dukung impor CSV atau Excel dengan pratinjau, validasi, laporan kesalahan per baris, konfirmasi, serta impor ulang tanpa duplikasi. Email siswa opsional.
- Izinkan pengaturan Google pribadi dan Google institusi terpisah untuk SMP dan SMA. Pertahankan username sebagai alternatif. Jangan mengaktifkan Google pribadi tanpa kebijakan dan persetujuan yang sesuai.
- Sediakan penerbitan, pembatalan, dan penerbitan ulang kode individual. Gunakan nilai acak yang aman, simpan hash, beri batas waktu dan tujuan, serta batasi percobaan. Jangan memasukkan kode ke URL, analitik, atau log. Pisahkan kode aktivasi, reset, dan QR kartu.

## 3. Implementasi Google

1. Gunakan integrasi resmi yang kompatibel dengan stack. Validasi respons Google di server, termasuk penerbit, tanda tangan, audience, masa berlaku dan perlindungan transaksi seperti state dan nonce sesuai alur. Jangan meminta kata sandi Google atau menyimpan token yang tidak diperlukan.
2. Cari pasangan issuer dan sub yang sudah diverifikasi. Jangan biarkan pustaka membuat pengguna baru atau menautkan otomatis hanya berdasarkan email.
3. Jika sudah tertaut, cek status akun, kebijakan, penugasan dan keanggotaan. Jangan meminta kode pertama lagi. Jika akses belum aktif, tampilkan status atau bantuan.
4. Jika belum tertaut, buat sesi aktivasi singkat dengan akses terbatas. Dilarang mengakses API siswa melalui sesi ini. Ganti akun membatalkan sesi aktivasi sebelumnya.
5. Saat kode diserahkan, ambil sekolah dan siswa dari undangan. Periksa status sekolah, tujuan, masa berlaku, jenjang, kebijakan, dan persetujuan. Untuk Google institusi validasi klaim domain terkelola yang sesuai dan kecocokan email terverifikasi yang ditetapkan sekolah. Jangan percaya akhiran email saja.
6. Setelah konfirmasi, validasi ulang dalam satu transaksi. Kunci atau perbarui undangan secara bersyarat, pastikan akun belum diklaim, tautkan identitas ke akun yang sudah disediakan, konsumsi kode, dan tulis audit. Jika gagal, batalkan seluruh transaksi. Dua permintaan bersamaan tidak boleh menghasilkan dua tautan.
7. Setelah transaksi berhasil, ganti sesi sementara dengan sesi siswa baru. Gunakan /play untuk SD, /connect untuk SMP, /rise untuk SMA. Periksa izin pada setiap permintaan server. Tangani nol atau lebih dari satu keanggotaan aktif melalui /status.
8. Untuk akun lama yang ingin menambah Google, wajibkan verifikasi ulang dari Profil. Untuk perpindahan sekolah, pertahankan ID dan gunakan prosedur transisi. Jangan membuat duplikat. Pastikan jalur masuk pengganti berfungsi sebelum melepas Google lama.

## 4. Jalur alternatif dan perlindungan siswa

- SD memakai username atau QR pengenal serta PIN enam digit di perangkat yang terdaftar untuk siswa itu. Perangkat baru memerlukan aktivasi didampingi. QR saja tidak memberikan akses. Jangan mengandalkan localStorage sebagai bukti kepercayaan perangkat.
- Untuk komputer bersama gunakan persetujuan sesi sementara oleh guru sesuai spesifikasi. Jika belum tersedia, nonaktifkan jalur tersebut dan jelaskan batasnya.
- SMP dan SMA tanpa Google dapat mengaktifkan username dan kata sandi melalui kode sekolah. Terapkan penyimpanan kredensial yang aman, pembatasan percobaan, dan pemulihan privat. Jangan tampilkan PIN atau kata sandi kepada staf.
- Terapkan kontrol sesi, pencabutan perangkat, isolasi sekolah, audit tanpa rahasia, serta pembatasan akses setelah pindah atau lulus. Jangan otomatis membagikan catatan konseling atau laporan sensitif kepada sekolah baru.
- Pakai data fiktif untuk pengujian. Hindari perubahan produksi, pengiriman pesan nyata, dan migrasi destruktif. Jangan memasukkan rahasia ke repositori. Jika konfigurasi eksternal belum tersedia, buat contoh variabel lingkungan tanpa nilai rahasia, dokumentasikan dependensi, dan batasi simulasi ke lingkungan tes.

## 5. Verifikasi wajib

Buat pengujian otomatis sesuai kemampuan proyek untuk skenario berikut dan jalankan pemeriksaan lint, tipe, pengujian, serta build yang tersedia.

| Skenario | Hasil |
|---|---|
| SMP, Google pribadi diizinkan, kode valid | Connect, satu akun internal, satu penautan |
| SMA, Google institusi sesuai undangan | Rise, login berikutnya tanpa kode |
| Gmail pribadi dilarang atau domain institusi salah | Tolak, sediakan ganti akun, kode belum terpakai |
| Kode salah, dibatalkan, kedaluwarsa atau dipakai ulang | Tidak ada akses atau penautan baru |
| Dua Google memakai satu kode bersamaan | Tepat satu transaksi berhasil |
| Identitas Google sudah dimiliki siswa lain | Tidak ada penggabungan atau pemindahan |
| Persetujuan tertunda atau akun ditangguhkan | Tidak ada akses kelas |
| Sesi aktivasi meminta data profil siswa | Ditolak server |
| Siswa tanpa Google | Aktivasi username dan kata sandi berhasil |
| Kartu SD saja atau PIN di perangkat baru | Belum memperoleh sesi siswa |
| Impor diulang atau siswa pindah | Tidak ada duplikasi, izin lama berakhir |
| Admin lintas sekolah atau siswa membuka jenjang lain | Akses data ditolak server |
| Logout di komputer bersama lalu tekan kembali | Tidak terlihat data siswa sebelumnya |

## 6. Laporan akhir

Berikan daftar perubahan dan file penting, migrasi serta cara membatalkannya, konfigurasi yang diperlukan, perintah menjalankan proyek, dan hasil tes aktual. Bedakan tes dengan penyedia tiruan dari verifikasi Google sungguhan. Sertakan langkah uji manual untuk siswa SD, SMP, SMA, dan admin. Jika ada hambatan, jelaskan dampaknya dan selesaikan bagian lain yang bisa diuji. Jangan menyatakan fitur siap produksi jika integrasi atau kontrol akses belum diuji.
