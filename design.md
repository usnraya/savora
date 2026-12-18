# Sistem desain ASG

Satu merek, lima pengalaman: SD ceria; SMP tenang dan suportif; SMA dewasa; sekolah dan pemerintah terstruktur serta profesional. Jangan meniru identitas lembaga resmi.

## Token
- Primary #4F91E8; primary-dark #245EA8; primary-light #EAF4FF.
- Secondary #8B7CE8; secondary-light #F1EDFF; pink #FFDCE8; yellow #FFE5A0; mint #DDF5E8.
- Background #F8FAFC; surface #FFFFFF; muted #F1F5F9; text #172B4D; secondary text #52647A; muted text #64748B; border #E2E8F0.
- Success #15803D; warning #B45309; danger #B91C1C; info #245EA8. Jangan hanya memakai warna untuk status; gunakan varian gelap untuk teks dan kontrol.
- Poppins untuk judul merek dan pelajar; Plus Jakarta Sans untuk isi, formulir, tabel, dan navigasi. Font di-host lokal melalui paket Fontsource; tidak memerlukan permintaan browser ke layanan font eksternal.
- Spasi 4/8/12/16/20/24/32/40/48/64px; radius kontrol 8–12px, kartu 16–20px, hero 24px; bayangan halus.
- Ikon fungsional Lucide secara konsisten. Maskot Asha adalah karakter pelindung biru orisinal; hindari pada penanganan kasus.

## Tata letak dan aksesibilitas
Mulai dari lebar 360px; breakpoint 768, 1024, dan 1440px. Navigasi bawah untuk pelajar di ponsel, sidebar di desktop. Tabel institusi dapat digulir horizontal secara terlokalisasi. Kontrol pelajar sekitar 44px. Sediakan label, status, fokus, error, disabled, dan loading yang jelas; dukung keyboard serta prefers-reduced-motion. Target WCAG 2.2 AA; verifikasi, jangan mengklaim kepatuhan tanpa audit.

## SAVORA — landing page V2 (rebrand)

Nama produk SAVORA (wordmark `savora`), visi pendukung A Safer Generation. Tagline: "Belajar tanpa takut. Bertumbuh tanpa batas." / "A Safe Place to Grow". Pilar: Learn, Connect, Protect, Grow. Misi: Protect. Educate. Empower.

**Token tambahan:** navy #172B4D (bagian Safe Space, footer), biru aksi #245EA8 (tombol, teks tautan), biru merek #4F91E8 (ilustrasi, bilah), langit #EAF4FF (hero), kuning #FFE5A0/#FFF2D2 (SD), merah muda #FFDCE8, mint #DDF5E8, lavender #F1EDFF. Putih sebagai kanvas dominan; pastel dipakai per pengalaman: SD kuning, SMP biru langit, SMA lavender, sekolah mint, pemerintah merah muda.

**Tipografi:** Poppins untuk judul dan wordmark, Plus Jakarta Sans untuk isi, via Fontsource (self-host). Hero 36–70px (clamp), judul bagian 28–46px, isi 16–18px.

**Tata letak:** lebar maksimum 1280px, margin 80px pada 1440px (`--gutter` clamp), jarak bagian 72–112px, radius kartu 28px, hero 32px, tombol 54px (utama) dan 44px (navigasi). Komposisi asimetris: kartu SMP diturunkan, bento 12 kolom, SDG 3 sebagai kartu besar, komposisi dua kolom tidak sama lebar.

**Logo:** perisai membulat, sosok terlindungi, dan bintang kuning kecil (`public/brand/*.svg`, juga `app/icon.svg` dan komponen `components/landing/brand.tsx`). Lucide hanya untuk ikon fungsional.

**Maskot Asha:** perisai biru langit membulat, mata oval, lengan dan kaki mungil, bintang kuning; lima pose (welcome, learning, support, celebrate, future) di `components/landing/art.tsx`.

### Struktur halaman (`app/page.tsx`)
Pengumuman prototipe, navigasi sticky (menu Eksplorasi dan laci seluler), hero, pilar merek, perjalanan pendidikan (SD/SMP/SMA), Safe Space (navy), bento fitur, ekosistem sekolah dan pemerintah, alur Prevention-Protection-Intervention, SDG, FAQ (`<details name="faq">`), bantuan, CTA akhir, footer. Halaman pendamping publik: `/jelajah/[slug]` (play, connect, rise, school, protect), `/mulai` (pilihan jenis akun dan jenjang), `/kebijakan` (privasi, pedoman, pengungkapan prototipe).

### Arsitektur komponen
`components/landing/`: announcement-bar, landing-navbar (klien), explore-menu (klien), hero-section, brand-pillars, educational-journey (berisi kartu perjalanan), safe-space-section, safe-space-preview (klien, hanya contoh), feature-bento, institution-ecosystem (berisi pratinjau sekolah dan pemerintah), protection-workflow, sdg-section, faq-section, help-section, final-cta, landing-footer, page-shell, art, brand, `landing.module.css`. Isi dan status fitur tunggal di `lib/landing/content.ts` (label "tersedia" vs "rencana" mengikuti implementasi). Komponen server secara default; hanya navbar, menu, dan pratinjau Safe Space yang klien.

### Inventaris aset
Ada: `public/brand/savora-logo.svg`, `savora-wordmark.svg`, `savora-icon.svg`, `app/icon.svg`; ilustrasi vektor SVG sementara (hero, journey SD/SMP/SMA, maskot lima pose, piala) di `components/landing/art.tsx`.
**Belum ada:** seluruh aset 3D clay WebP yang diminta (`public/mascots/*.webp`, `public/illustrations/*.webp`: hero-journey, journey-sd/smp/sma, safe-space, learning-quest, study-circle, savora-shield, savora-school, savora-protect). Tidak ada halaman yang merujuk berkas tersebut. Ilustrasi SVG memakai palet dan karakter yang sama sehingga dapat diganti tanpa mengubah tata letak. Pratinjau antarmuka (kartu Safe Space, kemajuan belajar, dasbor) dibuat dengan HTML dan CSS, bukan gambar.

### Batasan
Pratinjau Safe Space, kemajuan belajar, dasbor sekolah, dan statistik adalah contoh fiktif berlabel. Pilihan jenis akun dan jenjang di `/mulai` hanya menjelaskan jalur dan tidak disimpan; peran ditentukan server. Fitur bertanda "rencana" (Learning Quest/XP, Savora League, Study Circle, Future Path, verifikasi sekolah, program edukasi) belum ada.

## SAVORA Play — aplikasi seluler SD (`/sd/app`)

Pelajar SD masuk langsung ke aplikasi seluler (login lalu `/akun` mengarah ke `/sd/app`; `/sd/dashboard` meneruskan ke sana). Ponsel: lebar penuh dengan navigasi bawah; tablet: kolom terpusat hingga 760px; desktop: area konten lebar dan navigasi samping tanpa bingkai perangkat. Kontrol minimal 48–52px; ikon Lucide, lima menu (Beranda, Belajar, Bermain, Prestasi, Profil) dan ikon Bantuan selalu di header.

**Layar:** Beranda (sapaan, kartu level dengan "Tentang XP", enam ubin bergambar dari `public/sd-icon`, kartu Lanjut Belajar dan Tantangan Akademik, Misi Untukmu; kartu putih datar, bukan bayangan tebal), Belajar (tab Mata Pelajaran / Materi Pilihan; IPA, IPS, PPKn ditandai Segera hadir), Bermain (Learning Quest; tab Semua, Edukasi, Tantangan, Turnamen; klaim hadiah), Prestasi (tab Pencapaian dengan kartu XP, Badge, Rank), Profil (data akun, privasi, keamanan akun, keluar), Bantuan (panduan, Lapor Bantuan, orang tepercaya), Lapor Bantuan dan perkembangan laporan.

**Keputusan yang menyimpang dari mockup, dengan alasan keselamatan:**
- Adaptif per kelas SD (migrasi 26, 16 Des 2026): kelas diambil dari data sekolah tepercaya, bukan pilihan siswa. Kelas 1–2 (awal): teks dan tombol lebih besar, empat ubin besar (Belajar, Bermain, Prestasi, Bantuan), soal 3 butir. Kelas 3–4 (tengah): teks sedikit lebih besar, soal 4 butir. Kelas 5–6 (atas): tampilan bawaan. Materi, kuis, Kuis Kilat, tantangan, dan badge hanya untuk kelompok kelas siswa; materi kelas lain menampilkan catatan ramah. Bantuan dan Lapor Bantuan tetap ada untuk semua kelas. Tidak ada label kemampuan.
- Tab Rank (aturan produk 18 Des 2026, migrasi 42): urut **poin tanding**, bukan XP. Tanding cerdas cermat harian di `/sd/app/tanding`, `/smp/app/tanding`, `/sma/app/tanding`: dua pemain sejenjang dan sekelas menjawab 5 soal yang sama, skor lebih tinggi menang, seri tanpa perubahan. Tier Perunggu (0–199, +30/−5), Perak (200–499, +25/−10), Emas (500–899, +20/−15), Platinum (900–1399, +15/−20), Berlian (1400+, +10/−25); poin minimal 0; maksimal 10 tanding per hari; kunci jawaban dan skor hanya di server. Papan Sekolah/Kota/Provinsi/Nasional, hanya nama samaran (otomatis, atau ditulis sendiri di Profil: 3–16 huruf/angka, maks. 3 angka, kata kasar/kontak/nama mirip staf ditolak, unik; diperiksa server) dan gambar hewan; siswa bisa menyembunyikan diri. SD di Prestasi › Rank, SMP dan SMA di Progres; tombol "Tanding sekarang" di atas papan.
- Safe Space tidak ditawarkan untuk SD (khusus kelas 7+ dan usia 13+); bantuan SD lewat orang dewasa tepercaya dan Lapor Bantuan.
- IPA, IPS, PPKn punya kuis (migrasi 19).
- Badge dihitung dari penyelesaian yang dicatat server dan tidak menambah XP; level dan XP berasal dari `my_learning_progress()`.
- Data profil (nama, kelas, avatar, XP 1.280) tidak ditiru: akun fiktif tidak menyimpan nama; jenjang tidak ditampilkan sebagai pilihan.
- Indikator dev Next.js menutupi tab Beranda hanya pada mode dev.

**Gaya ceria (revisi):** judul Fredoka dan isi Nunito (self-host Fontsource), tombol dan kartu "tebal" dengan bayangan bawah, ubin berwarna pastel dengan stiker besar, navigasi bawah mengambang berbentuk pil, latar langit dengan awan. Ilustrasi anak SD (lima rambut/pose, termasuk berhijab), Asha, dan 18 stiker dibuat sebagai SVG orisinal di `components/student-app/kids.tsx`; ini pengganti sementara ilustrasi 3D clay akhir.

Berkas: `app/sd/app/**`, `components/student-app/**` (gaya `app.module.css`), `lib/learning/content.ts` dan `server.ts`.


## Keselarasan SD, SMP, SMA (aplikasi seluler)
Satu sistem responsif untuk ketiganya: tanpa bingkai ponsel, navigasi bawah pada ponsel/tablet, navigasi samping pada desktop. **SD (Play)**: Fredoka dan Nunito, kartu tebal berbayang, stiker, seragam merah-putih, warna cerah. **SMP (Connect)**: Poppins dan Plus Jakarta Sans, kartu bersih bergaris tipis, seragam putih-biru, aksen biru dan lavender; judul "savora. Connect". **SMA (Rise)** memakai cangkang yang sama (`StudentShell type="sma"`) dengan aksen lavender dan seragam putih-abu; fokusnya pertumbuhan pribadi (Eksplorasi: minat, jelajah, rencana, jurnal) tanpa XP atau peringkat. Menu bawah SD: Beranda, Belajar, Bermain, Prestasi, Profil; SMP: Beranda, Belajar, Safe Space, Komunitas, Profil; SMA: Beranda, Belajar, Safe Space, Eksplorasi, Profil. Gerak saat kursor: ubin dan baris terangkat 3–4px, ikon sedikit miring, durasi 150–200ms, dimatikan oleh prefers-reduced-motion. Fitur yang belum ada ditandai "Dalam rencana" dan tidak ditampilkan dengan angka palsu (tanpa anggota, suka, atau peringkat).


## SAVORA School — School Protection Center
Dashboard desktop-first dengan sidebar navy, header simulasi, kartu ringkasan, prioritas, dan akses cepat. Pada ponsel sidebar menjadi deretan navigasi yang dapat digulir horizontal. Tabel kasus dapat digulir secara lokal tanpa membuat seluruh halaman melebar. Data yang ditampilkan hanya kasus yang ditugaskan kepada akun sekolah melalui `school_cases()`; tidak ada angka sekolah keseluruhan atau data siswa palsu. Modul yang belum tersedia ditandai jelas. Detail kasus memakai CaseCard yang telah ada (status, risiko manusia, pesan pelajar, catatan internal, rujukan). Akses tetap diperiksa server dan database.
