# Ekosistem SAVORA: Website, App, dan Portal

Sejak 17 Des 2026, SAVORA punya tiga bagian dengan pintu masuk, navigasi, dan tampilan yang terpisah. Ketiganya tetap satu proyek Next.js, satu backend, dan satu database Supabase. Hak akses tetap diputuskan server dan RLS. Pintu yang dipilih hanya menentukan tampilan, tidak memberi hak apa pun.

| Bagian | Pintu | Pengguna | Karakter tampilan |
| --- | --- | --- | --- |
| SAVORA Website | `/` | Masyarakat, orang tua, calon pengguna | Landing page publik (`components/landing`). `/tentang` dialihkan permanen ke `/`. |
| SAVORA App | `/app` | Siswa SD, SMP, SMA | Mobile-first, terasa seperti aplikasi (`components/auth/app-entry.tsx`). PWA `start_url` = `/app`. |
| SAVORA Portal | `/portal` | Sekolah, pemerintah daerah, peninjau independen | Desktop-first, profesional (`components/portal`). Dashboard yang sudah ada tetap dipakai. |

## Pemisahan

- **App tidak menampilkan apa pun untuk institusi.** Tidak ada tautan ke Portal, `/sekolah`, `/pemerintah`, atau masuk staf. Footer App hanya berisi Bantuan, Orang tua, Privasi, Ketentuan, dan Tentang SAVORA. Tes `tests/e2e/masuk.spec.ts` memeriksa ini.
- **Portal** berisi masuk email dan kata sandi, Punya kode staf (`/gabung-staf`), dan Daftarkan sekolah (`/daftar-sekolah`). Tidak ada Google, PIN, atau kartu siswa.
- **Website** punya dua tombol di navigasi: Buka App (`/app`) dan Portal institusi (`/portal`). Bagian "Tiga pintu" (`components/landing/ecosystem-doors.tsx`) menjelaskan ketiganya.

## Arah pengalihan

| Kejadian | Tujuan |
| --- | --- |
| Siswa berhasil masuk (kata sandi, PIN, Google, kelas) | `/app`, lalu ke beranda jenjangnya sesuai sesi |
| Staf berhasil masuk lewat Portal | `/portal`, lalu ke dashboard sesuai peran |
| Membuka `/app` atau `/portal` dengan sesi aktif | Tujuan sesi (`destinationFor`), apa pun pintunya |
| Halaman staf tanpa sesi (`/sekolah/*`, `/pemerintah/*`, `/gabung-staf`, `/daftar-sekolah`, `/verifikasi-sekolah`) | `/portal` |
| Alamat lama `/masuk?untuk=staf` | `/portal`, dengan pesan galat ikut terbawa |
| Keluar | Siswa ke `/app?keluar=1`. Akun dengan peran `school` atau `government` ke `/portal?keluar=1`. Keduanya mengirim `Clear-Site-Data`. |

`/masuk` (formulir umum) dan `/masuk?jenjang=sd|smp|sma` tetap ada untuk pintasan aplikasi terpasang (`/buka/<jenjang>`), pesan galat, dan tes. Halaman ini tidak lagi ditautkan dari Website.

## Belum dikerjakan

- Dashboard Portal masih memakai dua kerangka lama: ruang akun (`components/workspace`, kini bermerek "SAVORA Portal") dan SAVORA Protect untuk pemerintah. Keduanya belum disatukan.
- Peninjau independen dan moderator belum punya peran sendiri di `my_experience_roles`. Halamannya (`/independen`, `/moderasi`) tetap dijaga RPC masing-masing.
- Subdomain terpisah (misalnya `app.` dan `portal.`) belum dibuat. Pemisahannya masih berdasarkan path dalam satu domain.
