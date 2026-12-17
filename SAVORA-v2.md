# SAVORA — Sistem akun siswa dan akses sekolah

**Rancangan produk v2.0 · 15 Desember 2026 · Untuk tim produk, desain, pengembang, dan sekolah**

> Siswa membuka SAVORA, masuk dengan akun yang sudah disiapkan sekolah, lalu langsung melihat beranda sesuai jenjang. Siswa yang masih memiliki sesi aktif bisa langsung melanjutkan kegiatan terakhir.

Dokumen ini menjelaskan rancangan untuk diuji bersama sekolah. Fitur yang disebutkan belum diverifikasi sebagai fitur yang sudah berjalan.

## Perubahan versi 2

Untuk SMP dan SMA, tombol **Masuk dengan Google** melayani pengguna baru dan lama. Pada aktivasi pertama, siswa memilih Google dahulu, lalu memasukkan kode unik dari sekolah. Pada login berikutnya dengan Google yang sama, sistem langsung memeriksa keanggotaan. SD tetap memakai username atau kartu dan PIN.

**Contoh sederhana** — Andi punya Gmail pribadi. Sekolahnya hanya perlu membuat data Andi di kelas 8A dan memberikan kode aktivasi. Admin tidak perlu meminta alamat Gmail pribadi saat impor. Setelah penautan berhasil, Andi membuka Connect dari HP maupun laptop dengan akun yang sama.

## 1. Keputusan utama

| Pertanyaan | Rancangan yang disarankan |
|---|---|
| Apakah sekolah perlu membuat email untuk setiap anak? | Tidak. Sekolah cukup mendaftarkan siswa. Email sekolah yang sudah tersedia bisa digunakan. |
| Apakah username saja cukup untuk SD? | Username hanya mengenali akun. Siswa juga perlu membuktikan bahwa akun itu miliknya. |
| Apakah semua anak SMP dan SMA harus punya Gmail pribadi? | Tidak. Siswa boleh memilih Google pribadi atau sekolah sesuai kebijakan sekolah dan kelayakan akun. Selalu sediakan jalur masuk tanpa Google. |
| Apakah siswa memilih SD, SMP, atau SMA di halaman masuk? | Tidak. Sistem membaca keanggotaan yang disahkan sekolah. |
| Perlu mengunduh tiga aplikasi? | Cukup satu SAVORA. Web langsung bisa digunakan dan pemasangan di perangkat bersifat opsional. |
| Siapa yang boleh mendaftar? | Sekolah mengajukan pendaftaran. Siswa mengaktifkan akun dari sekolah atau menghubungkan akun lama. |
| Apa yang berubah saat naik jenjang? | Beranda dan izin fitur mengikuti jenjang baru. Identitas siswa tetap sama selama akun dipertahankan. |

### Tiga pengalaman dalam satu aplikasi

| Jenjang | Beranda | Cara masuk yang diutamakan | Alternatif |
|---|---|---|---|
| SD | **Play** | Username pendek dan PIN pada perangkat yang telah didaftarkan | Pindai kartu sebagai pengganti mengetik username, lalu masukkan PIN |
| SMP | **Connect** | Google pribadi atau Google sekolah | Username dan kata sandi |
| SMA | **Rise** | Google pribadi atau Google sekolah | Username dan kata sandi |

**Usulan tambahan untuk SD.** PIN enam digit mudah disalin atau ditebak. Untuk uji coba, batasi penggunaannya pada perangkat yang telah didaftarkan khusus untuk akun itu. Di perangkat baru, minta aktivasi dengan pendampingan. Untuk komputer bersama gunakan sesi kelas yang disetujui guru. Uji apakah tambahan langkah ini praktis di sekolah sebelum peluncuran.

## 2. Apa yang dilihat siswa?

### Saat membuka SAVORA

1. Sistem memeriksa sesi dan keanggotaan aktif.
2. Jika keduanya valid, tampilkan beranda yang sesuai.
3. Jika belum masuk, tampilkan formulir masuk dalam satu layar utama.
4. Jika sudah masuk tetapi keanggotaan belum aktif, tampilkan status dan cara meminta bantuan. Jangan membuka data kelas.

### Contoh isi layar masuk

> **Masuk ke SAVORA**
>
> Gunakan akun dari sekolahmu.
>
> **Masuk dengan Google**
>
> atau
>
> **Nama pengguna**  
> Contoh: awan274
>
> **PIN atau kata sandi**  
> Tampilkan / Sembunyikan
>
> **Masuk**  
> **Pindai kartu siswa**
>
> Pertama kali di sini? **Aktifkan akun**  
> **Lupa akses?** · **Pasang SAVORA**
>
> Portal sekolah · Bantuan · Tentang SAVORA · Privasi

Di HP, letakkan tombol masuk dan pemindai dalam jangkauan ibu jari. Di laptop, tempatkan ilustrasi maskot di kiri dan formulir di kanan. Formulir tetap dapat dipakai tanpa kamera. Jangan tampilkan nama lengkap atau foto siswa hanya karena seseorang mengetik username.

### Navigasi setelah masuk

| Area | Play | Connect | Rise |
|---|---|---|---|
| Fokus | Belajar sambil bermain | Pertemanan dan komunikasi | Kemandirian dan masa depan |
| Kegiatan utama | Belajar, Bermain, Misi | Materi, Aktivitas kelas, Refleksi | Materi, Rencana belajar, Eksplorasi karier |
| Gaya | Maskot besar, kata pendek, warna cerah | Ilustrasi ringan dan warna biru | Tata letak ringkas, aksen ungu |
| Selalu tersedia | Bantuan, Profil, Keluar | Bantuan, Profil, Keluar | Bantuan, Profil, Keluar |

Pertahankan kartu aktivitas dan progres dari contoh Play. Pada laptop gunakan menu samping dan tiga kolom kartu. Pada HP gunakan dua kolom serta navigasi bawah dengan label teks. Pastikan pengguna bisa memperbesar teks, memakai keyboard, dan membedakan tindakan tanpa mengandalkan warna.

### Cara menemukan aplikasi

- Di halaman masuk dan Profil, tampilkan **Pasang SAVORA** bila pemasangan tersedia. Jika perlu langkah manual, tampilkan **Cara memasang** sesuai perangkat.
- Beri pilihan **Lanjut di browser**. Jika sudah terpasang dan dibuka dalam mode aplikasi, sembunyikan ajakan memasang.
- Di laptop, sediakan QR menuju alamat publik SAVORA untuk dibuka di HP. Beri label **Buka di HP**. QR ini tidak membawa sesi pengguna.
- Pindahkan halaman pengenalan panjang ke **Tentang SAVORA**. Hindari tiga tombol unduh terpisah untuk Play, Connect, dan Rise.

## 3. Sekolah menyiapkan akun

### Pendaftaran dan verifikasi

1. Perwakilan sekolah mengisi nama sekolah, identitas institusi, jenjang yang dilayani, serta kontak resmi penanggung jawab.
2. Tim SAVORA memeriksa kewenangan melalui kanal resmi sekolah. Selama pemeriksaan, impor data siswa belum tersedia.
3. Setelah disetujui, admin pertama mengaktifkan akun staf dan autentikasi multifaktor.
4. Admin menambahkan tahun ajaran, kelas, wali kelas, dan petugas yang boleh membantu pemulihan.
5. Sekolah meninjau pemberitahuan privasi dan menyelesaikan proses persetujuan yang berlaku sebelum memproses data siswa.

Satu sekolah dapat melayani beberapa jenjang. Simpan jenjang pada keanggotaan siswa agar unit SD dan SMP di bawah satu yayasan tidak tercampur.

### Impor Excel atau CSV

Contoh data fiktif. Impor dilakukan dari portal sekolah yang sudah terverifikasi. Identitas sekolah berasal dari sesi admin.

| kode_siswa | nama_panggilan | jenjang | kelas | tahun_ajaran | email_sekolah |
|---|---|---|---|---|---|
| 0017 | Alya | SD | 2A | 2026/2027 | |
| 0031 | Bima | SMP | 8B | 2026/2027 | bima@sekolah.example |
| 0042 | Citra | SMA | 10A | 2026/2027 | |

- Semua kolom kecuali email wajib untuk contoh ini. Kode siswa disimpan sebagai teks agar angka nol di depan tidak hilang. Gunakan kode lokal yang stabil dan tidak didaur ulang.
- Jangan meminta NIK, alamat rumah, tanggal lahir, PIN, atau kata sandi melalui berkas impor.
- Validasi kelas, jenjang, tahun ajaran, format email, dan kode ganda. Jangan menyatukan dua anak berdasarkan kesamaan nama.
- Tampilkan pratinjau jumlah siswa baru, pembaruan, konflik, dan baris gagal. Sertakan nomor baris serta saran perbaikan. Minta konfirmasi sebelum menyimpan.
- Impor ulang data yang sama tidak boleh membuat akun ganda. Siswa yang hilang dari berkas berikutnya tidak otomatis dikeluarkan.
- Untuk siswa pindahan, tawarkan **Hubungkan akun lama** sebelum membuat akun baru. Tahan baris yang belum jelas untuk diperiksa petugas.
- Hapus berkas mentah setelah proses sesuai jadwal retensi yang disetujui. Laporan hasil tidak berisi rahasia login.

### Pembagian akses

Sistem membuat username unik, misalnya **awan274**. Hindari nama lengkap, tanggal lahir, atau nomor induk sebagai username. Admin membagikan instruksi aktivasi secara individual. Kode aktivasi berlaku sekali, punya masa kedaluwarsa, dan dibatalkan saat kode pengganti diterbitkan. Jangan mengirim daftar kode ke grup kelas.

## 4. Aktivasi dan login sehari-hari

### A. Alya, kelas 2 SD, tanpa email

1. Alya menerima username dari wali kelas. Orang tua atau pendamping yang berwenang menerima kode aktivasi secara privat.
2. Pada perangkat keluarga, pilih **Aktifkan akun** dan masukkan username serta kode.
3. Pendamping memeriksa bahwa akun sesuai. Sistem mendaftarkan perangkat dan Alya membuat PIN enam digit secara privat.
4. SAVORA membuka Play. Pada kunjungan berikutnya, Alya dapat mengetik username atau memindai kartu lalu memasukkan PIN.
5. Bila perangkat berganti, pendamping meminta persetujuan perangkat baru. Perangkat lama dapat dicabut.

**Kartu siswa opsional.** QR berisi pengenal acak yang dapat dibatalkan. Tidak ada nama lengkap, kelas, PIN, atau kode aktivasi di dalamnya. Foto kartu saja tidak membuka akun. Jika kamera ditolak, kembali ke input username.

**Komputer kelas.** Guru masuk melalui portal staf dan menyetujui sesi sementara untuk siswa yang hadir pada komputer tertentu. Siswa memakai username atau kartu dan PIN. Hentikan sesi ketika siswa selesai atau waktu kelas habis. Jangan menyimpan status perangkat pribadi di komputer kelas. Jika fitur ini belum tersedia, batasi pilot SD pada perangkat keluarga yang didampingi.

### B. Bima, kelas 8 SMP, memakai Google pribadi

1. Admin mengimpor data Bima tanpa email lalu menyerahkan kode unik secara privat. Satu kode berlaku untuk satu siswa dan satu tujuan.
2. Bima menekan **Masuk dengan Google** dan memilih akun pribadinya.
3. Server memvalidasi Google. Karena identitas belum tertaut, sistem hanya membuka sesi aktivasi sementara tanpa akses ke data siswa.
4. Bima melihat alamat akun Google miliknya, pilihan **Ganti akun**, dan kolom **Kode aktivasi dari sekolah**. Ia memasukkan kode dan menekan **Lanjutkan**.
5. Server memeriksa undangan, status sekolah, jenjang, kebijakan Google pribadi, kelayakan dan persetujuan yang diperlukan. Jika persetujuan masih tertunda, tampilkan status terbatas. Jangan memberikan akses kelas.
6. Bima mengonfirmasi **Hubungkan akun ini**. Server memeriksa ulang semua syarat, menautkan Google ke akun Bima yang sudah ada dan menandai kode terpakai dalam satu transaksi.
7. Sesi aktivasi diganti dengan sesi siswa. Bima langsung melihat Connect. Saat masuk di laptop dengan Google yang sama, ia tidak perlu mengulang kode.

### C. Citra, kelas 10 SMA, memakai Google sekolah

Citra juga memilih Google terlebih dahulu lalu memasukkan kode sekolah pada aktivasi pertama. Server memeriksa email terverifikasi yang ditetapkan sekolah dan domain institusi yang disetujui. Jika tidak cocok, tampilkan **Ganti akun Google**. Kode tetap bisa dipakai sampai kedaluwarsa. Jika cocok dan semua syarat terpenuhi, Citra mengonfirmasi penautan dan masuk ke Rise.

### D. Siswa tanpa Google

Pilih **Aktifkan akun** lalu **Gunakan nama pengguna**. Masukkan kode sekolah, selesaikan verifikasi, dan buat kata sandi. Jika sudah memiliki akun aktif, masuk melalui metode lama lalu gunakan **Profil → Metode masuk → Tautkan Google** dengan verifikasi ulang. Jangan gunakan kode aktivasi pertama untuk mengambil alih akun yang sudah aktif.

### Pengaturan sekolah dan kasus khusus

| Kondisi | Perilaku yang diharapkan |
|---|---|
| Sekolah mengizinkan Google pribadi dan sekolah | Siswa bebas memilih salah satu. Tidak wajib menautkan keduanya. |
| Sekolah hanya mengizinkan Google institusi untuk login Google | Tolak Google pribadi dan tawarkan akun sekolah atau username. |
| Sekolah tidak menggunakan Google | Sediakan username dan kata sandi. |
| Belum ada kebijakan sekolah | Usulan awal berupa username aktif dan Google dinonaktifkan sampai admin menentukan kebijakan. |
| Identitas sudah tertaut tetapi kelas belum aktif | Buka halaman status. Jangan meminta kode aktivasi baru. |
| Salah memilih Google yang belum tertaut | Tawarkan ganti akun sebelum konfirmasi. Batalkan sesi sementara sebelumnya. |
| Siswa sudah pindah atau sebelumnya memakai Play | Verifikasi akun lama melalui alur transisi. Pertahankan ID yang sama. |
| Kebijakan Google berubah | Siapkan metode pengganti, beri tahu siswa, lalu cabut akses yang tidak lagi diizinkan pada tanggal efektif. |
| Kode hilang atau bocor | Batalkan dan terbitkan pengganti secara privat. Bila sudah diklaim pihak lain, hentikan akses terkait dan tinjau melalui petugas. |

Admin mengatur Google pribadi dan sekolah secara terpisah per jenjang SMP dan SMA. Username tetap tersedia sebagai jalur alternatif. Aturan dibaca dari sekolah pada undangan atau keanggotaan, bukan dari pilihan siswa. Google pribadi hanya berlaku jika syarat usia, kebijakan penyedia, serta proses persetujuan terkait terpenuhi. Jika status belum jelas, arahkan ke bantuan sekolah.

### Teks layar aktivasi Google

> **Hubungkan akun sekolahmu**
>
> Kamu masuk dengan akun Google yang dipilih. Masukkan kode yang diberikan sekolah untuk membuka SAVORA.
>
> **Kode aktivasi dari sekolah**  
> **Lanjutkan** · **Ganti akun Google**  
> Belum punya kode? **Hubungi wali kelas**

Jika kode gagal, gunakan pesan “Kode belum bisa digunakan. Periksa kembali atau minta bantuan sekolah.” Jangan menampilkan nama pemilik kode. Jika sesi aktivasi kedaluwarsa, mulai ulang lewat Google.

### Aturan penautan Google

- Gunakan alur resmi Google. SAVORA tidak meminta kata sandi Google.
- Server memvalidasi tanda tangan token, penerbit, tujuan aplikasi, masa berlaku, dan perlindungan transaksi login yang sesuai dengan alur Google.
- Simpan pasangan penerbit dan pengenal stabil Google (sub) sebagai kunci identitas eksternal. Email dapat berubah. Alamat atau domain email saja tidak memberikan akses kelas.
- Saat mengganti atau melepas Google, verifikasi ulang identitas dan pastikan jalur masuk pengganti sudah berfungsi. Cabut sesi yang tidak lagi sah.
- Jika Google belum ditautkan, arahkan ke aktivasi atau bantuan tanpa mengungkap data siswa lain.

## 5. Bantuan dan pemulihan

| Kendala | Tindakan siswa | Tindakan sistem atau petugas |
|---|---|---|
| Lupa username | Hubungi wali kelas | Verifikasi identitas dan serahkan username secara privat |
| Lupa PIN SD | Pilih Lupa akses bersama pendamping | Verifikasi pendamping yang sudah tercatat, terbitkan kode reset sekali pakai, cabut sesi lama |
| Lupa kata sandi | Minta tautan ke kontak terverifikasi atau bantuan sekolah | Batasi permintaan, batalkan tautan lama, minta kata sandi baru |
| Google sekolah dinonaktifkan | Hubungi admin sekolah | Verifikasi identitas melalui jalur independen, putuskan tautan lama, aktifkan cara masuk pengganti |
| Kartu hilang | Laporkan ke sekolah | Nonaktifkan QR lama dan terbitkan kartu baru |
| HP hilang | Minta pencabutan perangkat | Cabut sesi dan kepercayaan perangkat, tinjau aktivitas akses |
| Kelas atau jenjang keliru | Pilih Laporkan data kelas | Admin memeriksa daftar resmi, memperbaiki keanggotaan dan memperbarui akses |
| Sekolah lama tidak merespons | Hubungi dukungan SAVORA | Petugas meninjau bukti melalui sekolah baru dan pendamping sesuai kebijakan. Tahan penggabungan hingga identitas jelas |

Guru dan admin hanya bisa memulai pemulihan sesuai wewenangnya. Mereka tidak dapat melihat PIN lama, menentukan PIN permanen, atau masuk sebagai siswa. Beri tahu kontak terverifikasi saat ada perubahan penting.

**Contoh pesan untuk siswa SD**

- Login gagal — “Belum berhasil masuk. Coba lagi atau minta bantuan gurumu.”
- Kamera tidak bisa digunakan — “Ketik nama penggunamu untuk melanjutkan.”
- Kode kedaluwarsa — “Kode ini sudah tidak bisa dipakai. Minta kode baru ke sekolah.”

## 6. Naik kelas, pindah sekolah, dan lulus

Pisahkan **akun siswa** dari **keanggotaan sekolah**. Akun menyimpan identitas internal. Keanggotaan menyimpan sekolah, jenjang, kelas, tahun ajaran, status, dan tanggal berlaku.

| Peristiwa | Perlakuan |
|---|---|
| Naik kelas dalam satu jenjang | Admin meninjau daftar promosi. Tutup keanggotaan kelas lama pada tanggal efektif dan aktifkan yang baru. |
| SD ke SMP | Verifikasi penerimaan, siapkan Google atau kata sandi, hentikan akses PIN SD saat transisi, buka Connect. |
| SMP ke SMA | Pastikan ada jalur login pengganti sebelum Google lama ditutup. Aktifkan Rise setelah keanggotaan baru berlaku. |
| Pindah sekolah di tengah tahun | Verifikasi pemilik akun dan penerimaan sekolah tujuan. Cabut akses kelas lama dan perbarui sesi. |
| Belum punya sekolah baru | Tampilkan status transisi, bantuan dan pengaturan akun terbatas. Tutup akses kelas dan komunitas lama. |
| Lulus SMA | Akhiri keanggotaan sekolah. Sediakan informasi ekspor, penutupan akun, dan masa penyimpanan sesuai kebijakan yang disetujui. |

### Contoh perpindahan Alya

Alya menyelesaikan kelas 6. SMP tujuan membuat undangan penerimaan. Alya dan pendamping membuka **Hubungkan akun lama** lalu menyelesaikan verifikasi. Petugas memeriksa kecocokan. Pada tanggal masuk, akun yang sama membuka Connect. Alya tetap dapat melihat pencapaian pribadi yang diizinkan. Guru SMP hanya mendapat akses ke data yang diperlukan di sekolah baru.

**Jika dua sekolah mengklaim akun yang sama**, hentikan perubahan otomatis. Petugas memeriksa konflik. Untuk versi awal, izinkan satu keanggotaan siswa aktif pada satu waktu. Kebijakan siswa yang terdaftar di dua institusi perlu diputuskan tersendiri.

## 7. Peran, izin, dan privasi

| Peran | Dapat melakukan | Batas akses |
|---|---|---|
| Siswa | Membuka beranda, mengelola akses sendiri, melihat progres | Tidak mengubah jenjang atau sekolah sendiri |
| Orang tua atau wali terverifikasi | Membantu aktivasi dan pemulihan sesuai kebijakan | Tidak otomatis membaca cerita atau percakapan pribadi |
| Wali kelas | Memeriksa kelas yang ditugaskan dan mengajukan bantuan akun | Tidak melihat rahasia login atau kelas lain |
| Admin sekolah | Mengelola daftar siswa, kelas, staf, dan perpindahan | Terbatas pada sekolahnya. Tidak otomatis membuka isi laporan |
| Petugas pendamping | Menangani kasus yang ditugaskan secara khusus | Akses terbatas pada tujuan dan periode penanganan |
| Tim operasional SAVORA | Memverifikasi institusi dan menangani konflik akun | Akses khusus perlu alasan, pembatasan waktu, serta catatan audit |

### Data yang boleh mengikuti siswa

| Kelompok data | Saat pindah sekolah |
|---|---|
| Identitas internal dan preferensi pribadi | Tetap terhubung selama akun dipertahankan |
| Lencana, XP, progres belajar | Bisa tampil untuk siswa sesuai kebijakan. Tentukan terpisah apa yang boleh dilihat sekolah baru |
| Keanggotaan kelas, grup, dan peran | Akses lama berakhir. Sekolah baru memberikan izin baru |
| Laporan perundungan, konseling, dan cerita pribadi | Tidak dipindahkan otomatis. Penanganan kasus aktif mengikuti prosedur perlindungan anak tersendiri |
| Google milik sekolah lama | Lepaskan saat tidak lagi berwenang dan pastikan tersedia jalur pemulihan |

Untuk versi awal, batasi kegiatan sosial pada kelas yang disahkan. Tunda pesan pribadi lintas sekolah dan penemuan profil publik. Sebelum membuka fitur cerita, jelaskan siapa yang dapat membaca, kapan petugas dapat menindaklanjuti, dan ke mana siswa bisa meminta bantuan jika pihak yang dilaporkan adalah staf sekolah.

## 8. Panduan teknis untuk pengembang

### Rute aplikasi

| Rute | Fungsi |
|---|---|
| / | Periksa sesi dan buka beranda atau halaman masuk |
| /masuk | Google, username, dan pemindai kartu |
| /aktivasi | Aktifkan undangan atau hubungkan akun lama |
| /pulihkan | Pemulihan akun |
| /play, /connect, /rise | Beranda sesuai hak akses |
| /status | Keanggotaan tertunda atau transisi |
| /profil/perangkat | Tinjau perangkat dan cabut sesi |
| /sekolah/daftar | Pengajuan sekolah |
| /sekolah | Portal staf dengan izin sesuai peran |
| /pasang, /tentang, /bantuan, /privasi | Informasi publik |

### Model data minimum

| Entitas | Isi utama | Aturan penting |
|---|---|---|
| Akun | ID acak, username, nama tampilan, status | Username unik. ID tetap meski username berubah |
| Sekolah | ID, identitas institusi, status verifikasi | Hanya sekolah terverifikasi boleh mengimpor |
| Kelas | Sekolah, jenjang, nama kelas, tahun ajaran | Kelas harus berada di sekolah yang sama dengan keanggotaan |
| Siswa sekolah | Sekolah, kode lokal, ID akun | Kombinasi sekolah dan kode lokal unik |
| Keanggotaan | Akun, kelas, tanggal mulai dan selesai, status | Simpan riwayat. Cegah dua periode aktif bertumpuk untuk versi awal |
| Identitas login | Akun, metode, penerbit, sub, atau hash kredensial | Satu identitas Google hanya untuk satu akun |
| Kebijakan login | Sekolah, jenjang, izin Google pribadi dan institusi, domain, tanggal berlaku | Perubahan dicatat dan diperiksa ulang saat masuk |
| Sesi aktivasi | Identitas Google terverifikasi, tujuan, kedaluwarsa, status | Tidak berwenang membaca data kelas |
| Persetujuan | Akun, ruang lingkup, versi, status, waktu | Simpan bukti seperlunya dengan akses terbatas |
| Undangan | Tujuan, akun, hash kode, kedaluwarsa, waktu pakai | Sekali pakai, terikat tujuan |
| Kartu | Akun, hash pengenal acak, status | Dapat dicabut terpisah dari akun |
| Perangkat dan sesi | Akun, bukti pendaftaran perangkat, masa berlaku, status pencabutan | Pisahkan perangkat pribadi dari sesi sementara |
| Penugasan staf | Akun staf, peran, sekolah, kelas, periode | Periksa cakupan pada setiap permintaan |
| Relasi wali | Akun siswa, kontak terverifikasi, cakupan, status | Perubahan perlu verifikasi dan pencatatan |
| Audit | Pelaku, tindakan, target, waktu, hasil | Jangan merekam PIN, token, atau isi cerita |

Simpan catatan sensitif di area dengan kontrol akses terpisah. Jangan memasukkan isinya ke respons profil, daftar kelas, laporan impor, atau analitik umum.

### Logika pengalihan

~~~text
Jika Google valid tetapi belum tertaut, izinkan hanya alur /aktivasi.
Jika sesi siswa tidak valid di halaman terlindungi, buka /masuk.
Jika akun ditangguhkan, tampilkan status dan bantuan.
Jika pengguna masuk melalui portal staf, periksa penugasan staf.
Untuk siswa, ambil keanggotaan aktif pada tanggal hari ini.
Jika jumlahnya bukan satu, buka /status untuk peninjauan.
Jika sekolah belum terverifikasi, batasi akses ke /status.
Jika metode login perlu diperbarui, selesaikan transisi dahulu.
SD membuka /play.
SMP membuka /connect.
SMA membuka /rise.
Jenjang tidak dikenal membuka /status.
~~~

Pengalihan hanya mengatur tampilan. Server memeriksa izin setiap kali data diminta atau diubah. Mengetik alamat beranda lain secara manual tidak boleh membuka data jenjang lain.

### Kontrol sebelum uji coba

- Gunakan HTTPS dan sesi yang bisa dicabut. Untuk web, lindungi cookie sesi dengan Secure, HttpOnly, dan SameSite yang sesuai. Lindungi operasi perubahan data dari permintaan lintas situs yang tidak sah.
- Simpan kata sandi menggunakan hash adaptif seperti Argon2id dengan salt unik. Untuk PIN pendek, gunakan perlindungan tambahan di sisi server dan bukti perangkat terdaftar. Jangan menyimpan PIN asli atau menganggap QR sebagai faktor rahasia.
- Batasi percobaan masuk, permintaan kode, dan pemulihan per akun serta sumber permintaan. Terapkan jeda bertahap dan sediakan bantuan saat siswa terkunci.
- Cabut sesi ketika akun ditangguhkan atau akses berubah. Pada perangkat bersama, matikan opsi tetap masuk, bersihkan data lokal saat keluar, dan uji tombol kembali.
- Untuk PWA, simpan hanya aset publik yang diperlukan untuk penggunaan offline pada versi awal. Jangan menyimpan respons profil, daftar kelas, laporan, atau token dalam cache aplikasi.
- Catat perubahan keanggotaan, reset, penautan Google, dan tindakan admin. Batasi pembacaan log serta tentukan masa simpannya.
- Tinjau proses persetujuan, akses wali, retensi, penghapusan, pemulihan cadangan, dan penanganan insiden bersama penanggung jawab perlindungan data dan anak sebelum menggunakan data nyata.

## 9. Tahapan pengembangan

### Tahap 1 — Uji alur inti dengan data fiktif

- [ ] Halaman masuk responsif, aktivasi, bantuan, dan tiga beranda.
- [ ] Portal sekolah, verifikasi staf, impor dengan pratinjau dan penanganan duplikat.
- [ ] Username dan PIN SD pada perangkat terdaftar, Google pribadi dan sekolah, serta username dan kata sandi SMP/SMA.
- [ ] Pemeriksaan hak akses, pemulihan, pencabutan sesi, dan audit.
- [ ] Uji akses siswa tanpa email dan keluarga yang berbagi HP.

### Tahap 2 — Pilot sekolah terbatas

- [ ] Selesaikan tinjauan keamanan, privasi, dan prosedur pendampingan.
- [ ] Uji kartu QR dan komputer kelas bersama guru.
- [ ] Uji pemasangan aplikasi di perangkat yang digunakan sekolah.
- [ ] Jalankan simulasi kenaikan kelas, perpindahan, dan penutupan akun Google sekolah.
- [ ] Ukur keberhasilan aktivasi, waktu menuju beranda, serta jumlah siswa yang perlu dibantu. Pisahkan hasil per jenjang tanpa mencatat rahasia.

### Tahap 3 — Perluasan

Pertimbangkan portal wali mandiri, dan fitur komunitas setelah sekolah menyetujui prosedur verifikasi, moderasi, pelaporan, serta penanganan kasus. Setiap fitur dapat diluncurkan terpisah.

## 10. Kriteria penerimaan

| Uji | Hasil yang harus terlihat |
|---|---|
| Siswa membuka web pertama kali | Formulir masuk dan pilihan pemasangan terlihat tanpa melewati pengenalan panjang |
| Siswa kembali dengan sesi valid | Langsung ke beranda sesuai keanggotaan aktif |
| Siswa SD tanpa email | Dapat mengaktifkan akun dengan pendamping dan masuk ke Play |
| Kartu SD difoto orang lain | Pindaian saja tidak membuka profil atau beranda |
| PIN benar di perangkat baru | Sistem meminta aktivasi perangkat yang sah |
| Siswa menolak izin kamera | Username tetap dapat digunakan |
| Siswa SMP memakai Google tertaut | Connect terbuka tanpa memilih jenjang |
| Google belum tertaut | Tidak dibuat akun baru dan tidak ada data kelas yang terbuka |
| Google pribadi dan kode SMP valid | ID lama dipertahankan, kode terpakai, Connect terbuka |
| Google sekolah dan kode SMA valid | Rise terbuka lalu login kedua melewati aktivasi |
| Dua permintaan memakai kode yang sama | Hanya satu penautan berhasil |
| Sekolah melarang Google pribadi | Tidak ada akses kelas, kode tidak hangus karena salah memilih Google |
| Persetujuan belum selesai | Akses dibatasi, kode belum dikonsumsi |
| Siswa SMA tanpa Google | Username dan kata sandi membuka Rise |
| Berkas diimpor dua kali | Tidak ada akun atau keanggotaan ganda |
| Siswa SD membuka alamat Rise | Server menolak data Rise |
| Admin sekolah A meminta kelas sekolah B | Server menolak permintaan dan mencatat kejadian |
| Siswa keluar dari komputer kelas | Tombol kembali tidak memunculkan data siswa sebelumnya |
| Siswa pindah sekolah | Akses lama dicabut, progres pribadi yang diizinkan tetap ada, laporan sensitif tidak ikut terbuka |
| Dua keanggotaan aktif terdeteksi | Sistem menahan akses kelas dan meminta peninjauan |
| Kode pemulihan dipakai ulang | Kode ditolak |
| Browser tidak mendukung pemasangan langsung | Aplikasi tetap bisa dipakai lewat web |

## 11. Keputusan yang masih perlu disepakati

| Pertanyaan | Saran awal | Pihak yang perlu menyetujui |
|---|---|---|
| Siapa yang mendampingi aktivasi SD jika wali tidak tersedia? | Petugas sekolah yang ditunjuk dengan verifikasi dan audit | Sekolah dan tim perlindungan anak |
| Apakah Google pribadi diizinkan? | Uji sejak pilot pada sekolah yang mengizinkan dan telah memenuhi proses persetujuan. Pastikan jalur tanpa Google berfungsi | Sekolah dan tim privasi |
| Berapa lama sesi, kode, dan data disimpan? | Bedakan perangkat pribadi, komputer kelas, data akademik, dan laporan sensitif | Tim keamanan dan privasi |
| Apakah tiap sekolah punya perangkat kelas? | Survei sebelum menentukan prioritas pemindai dan sesi kelas | Tim produk dan guru |
| Apa yang terjadi setelah lulus SMA? | Sediakan masa transisi dan mekanisme ekspor atau penutupan yang jelas | Sekolah dan pengelola SAVORA |

## 12. Rujukan teknis

- [Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect) — validasi identitas dan proses masuk.
- [Google OpenID Connect API Reference](https://developers.google.com/identity/openid-connect/reference) — pengenal akun Google dan isi token.
- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) — penyimpanan kata sandi.
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) — pembatasan percobaan, autentikasi ulang, dan pesan kegagalan.

Rujukan ini membantu tim memeriksa implementasi teknis. Pilihan jenjang, PIN, alur sekolah, dan tahapan peluncuran merupakan usulan desain SAVORA yang perlu diuji.
