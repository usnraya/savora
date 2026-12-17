# Temuan keamanan prototipe

Tinjauan statis awal, tanpa eksekusi migrasi atau pengujian RLS.

1. Fungsi laporan dan cerita menerima teks bebas tanpa pemisahan demo dan tanpa layanan safeguarding aktif. Akses pengguna ke konten dan fungsi kasus dicabut; jangan aktifkan sebelum ada rancangan demo terisolasi dan protokol yang disetujui.
2. Migrasi fondasi menambahkan institusi, afiliasi tepercaya, dan constraint penugasan sekolah. Constraint `NOT VALID` tidak memeriksa baris lama; inventarisasi, perbaikan data, dan validasi terpisah diperlukan sebelum aktivasi. Pengaitan institusi kasus dengan laporan masih mengandalkan operator.
3. Akses independen kini dirancang memerlukan clearance per kasus, tanpa peran sekolah, tanpa afiliasi ke institusi kasus atau afiliasi pelapor, dan bukan pelapor sendiri. Pemeriksaan ini bergantung pada data lengkap dan tidak membuktikan ketiadaan konflik lain. Penugasan independen yang bertentangan masih dapat disimpan oleh operator, tetapi pemeriksaan akses menolaknya. Proses penilaian dan pencabutan clearance perlu dirancang dan diaudit.
4. Akses perkembangan laporan setelah pencabutan peran pelajar belum didefinisikan secara memadai. Tentukan kebijakan akses serta cara mencabutnya sebelum fitur diaktifkan.
5. Tes SQL historis mengasumsikan fitur aktif. Tes lockdown ditambahkan, tetapi belum dijalankan. Tes menyeluruh dengan identitas dan institusi berbeda tetap wajib.
6. Tinjauan sesi menemukan header anti-cache Supabase tidak diteruskan saat refresh cookie. Proxy sekarang meneruskan header dan mempertahankannya saat ada beberapa penulisan; pengujian menggunakan mock, belum melalui CDN atau Supabase nyata.
7. Fondasi XP belum aktif: jawaban tersedia di browser dan skor pada percobaan tak terbatas memungkinkan pemulihan jawaban. Tes SQL kini memeriksa pesan penolakan identitas untuk menghindari error privilege internal yang salah dianggap berhasil, tetapi belum dijalankan; uji RLS terpisah, hak warisan, dan konkurensi tetap diperlukan sebelum akses diaktifkan.

Migrasi awal telah diubah agar tidak memberi akses pengguna; migrasi lanjutan juga mencabut akses jika migrasi awal sudah pernah diterapkan. Fondasi dan tes SQL baru belum dieksekusi atau diverifikasi; pengujian identitas/RLS, konkurensi perubahan afiliasi dan clearance, serta tinjauan independen masih diperlukan. Fungsi sensitif tetap dicabut. Tidak ada database yang dimodifikasi dalam pekerjaan ini; ini bukan kesiapan produksi.
