# Laporan akhir SAVORA v2: akun siswa dari sekolah

Status per 16 Desember 2026. Prototipe dengan data fiktif; **belum siap produksi** (lihat bagian Batasan).
Rincian teknis per tahap dan SQL pembatalan: [student-accounts.md](student-accounts.md).

## 1. Ringkasan perubahan

| Tahap | Isi | File penting |
|---|---|---|
| 1–2 | `/` menjadi halaman masuk, landing pindah ke `/tentang`; model akun, identitas, keanggotaan, kebijakan, undangan, persetujuan | `app/page.tsx`, `app/masuk`, `app/tentang`, migrasi 11 |
| 3 | Masuk dengan Google (OIDC + PKCE di server, tanpa penautan otomatis lewat email); urutan pilih Google → kode → konfirmasi → beranda | `lib/auth/google.ts`, `app/auth/google/*`, `app/aktivasi/google` |
| 4 | Nama pengguna + kata sandi, SD dengan PIN di perangkat terdaftar, kartu QR, pemulihan, perangkat dan sesi | migrasi 12, `app/aktivasi/*`, `app/pulihkan`, `app/profil/perangkat`, `lib/auth/pin.ts`, `lib/auth/device.ts` |
| 5 | Portal admin: impor dengan pratinjau, kode individual, kebijakan login, persetujuan, akhiri keanggotaan | migrasi 13, `app/(workspace)/[role]/akun-siswa/*` |
| 6 | Profil → Cara masuk: verifikasi ulang, tautkan/lepas Google, tambah kata sandi | migrasi 14, `app/profil/masuk`, `lib/auth/reverify.ts` |
| 7 | Pindah sekolah/naik jenjang tanpa akun ganda | migrasi 15, `app/pindah` |
| 8 | MFA TOTP wajib untuk staf, wali kelas dan petugas pemulihan, kode staf, pendaftaran dan verifikasi sekolah, impor `.xlsx` | migrasi 16, `app/keamanan`, `app/gabung-staf`, `app/daftar-sekolah`, `app/verifikasi-sekolah`, `lib/school/xlsx.ts` |
| 9 | Sesi komputer kelas bersama dengan persetujuan guru | migrasi 17, `app/masuk/kelas`, `lib/auth/classroom.ts`, `proxy.ts` |
| 10 | Kartu QR siswa SD: terbit, cetak, cabut; pemindai cadangan jsQR untuk iPhone | migrasi 18 (diterapkan 16 Des 2026), `components/school/student-card-form.tsx`, `components/auth/card-scanner.tsx` |
| 11 | Halaman info sebelum masuk: Yang perlu disiapkan (`/persiapan`), Privasi (`/privasi`), Ketentuan dan pedoman (`/ketentuan`), Untuk orang tua (`/orang-tua`). Halaman lama dialihkan: `/mulai` ke `/persiapan`, `/kebijakan` ke `/ketentuan`, `/login` ke `/masuk`, `/instal/[jenjang]` ke `/pasang`. Status fitur di `/tentang` disesuaikan dengan yang sudah tersedia | `components/info/info-page.tsx`, `app/persiapan`, `app/privasi`, `app/ketentuan`, `app/orang-tua`, `lib/landing/content.ts`, `tests/e2e/info.spec.ts` |

## 2. Migrasi

| Migrasi | Status di proyek demo `savora` |
|---|---|
| 11 `student_accounts` | diterapkan |
| 12 `alternate_login` | diterapkan |
| 13 `school_admin` | diterapkan |
| 14 `profile_login_methods` | diterapkan |
| 15 `school_transfer` | diterapkan |
| 16 `school_staff_mfa` | diterapkan; Pemerintah Supervisor = verifikator |
| 17 `classroom_sessions` | diterapkan |
| 08–10 (belajar SMP, Study Circle, eksplorasi SMA) | **diterapkan 16 Des 2026** atas persetujuan pengguna; menerima akun v2 sesuai jenjang. Setelah diterapkan: semua tes SQL lulus kecuali `protection.sql` (ditandai HISTORICAL ONLY), halaman SMP/SMA terbuka tanpa galat, dan refleksi minat SMA tersimpan lewat aplikasi |
| 18 (kartu QR) | **diterapkan 16 Des 2026** atas persetujuan pengguna; `student_cards.sql` lulus di database yang sudah diterapkan |

Cara membatalkan tiap migrasi ada di `student-accounts.md` (bagian "Membatalkan migrasi N"). Semua migrasi aditif; data siswa tidak dihapus.

## 3. Konfigurasi

`.env.local` (tidak di-commit):

| Variabel | Untuk | Status saat ini |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | semua | terisi |
| `SAVORA_AUTH_SECRET` (≥ 32 karakter acak) | cookie bertanda tangan: aktivasi, verifikasi ulang, pindah, komputer kelas | terisi (dibuat acak) |
| `SUPABASE_SERVICE_ROLE_KEY` | aktivasi, masuk dengan nama pengguna/PIN, pemulihan, pindah, komputer kelas | terisi dan terverifikasi |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Masuk dengan Google | terisi dan terverifikasi (pengalihan ke Google berhasil) |
| `NEXT_PUBLIC_APP_URL` (opsional) | URL callback Google di balik proxy | — |

Google Cloud: OAuth client tipe Web, redirect URI `http://localhost:3000/auth/google/callback` (dan domain produksi). Supabase: MFA TOTP aktif (bawaan).

## 4. Perintah

```
npm install
npm run dev          # http://localhost:3000
npm run lint
npm run typecheck
npm run test         # Vitest
npm run test:e2e     # Playwright (memakai .env.demo.local untuk akun demo)
npm run build
npx supabase db query --remote=<ref> -f supabase/tests/<nama>.sql --yes   # tes SQL, selalu di-rollback
```

## 5. Hasil tes aktual

| Pemeriksaan | Hasil |
|---|---|
| `npm run lint` | lulus |
| `npm run typecheck` | lulus |
| Vitest | 25 berkas, 217 tes, semua lulus (sesekali runner Vitest gagal memuat berkas; lulus saat diulang) |
| `npm run build` | berhasil |
| Playwright `masuk`, `akun-siswa`, `profil-masuk`, `staf` | 28 lulus (termasuk QR TOTP tampil, jadi MFA aktif di proyek) |
| SQL `student_accounts`, `alternate_login`, `school_admin`, `profile_login_methods`, `school_transfer`, `school_staff`, `classroom_sessions`, `role_authorization` | lulus pada database demo setelah migrasi 11–17 (setiap tes di-rollback) |
| Playwright `demo-session` | 4 gagal sejak sebelum pekerjaan ini (judul UI lama), tidak terkait |

Tes SQL sempat menemukan celah: pemeriksaan admin yang menghasilkan `NULL` dianggap lolos. Celah ini diperbaiki di migrasi 16 sebelum diterapkan, dan semua tes kini memakai `is distinct from` agar tidak lolos diam-diam.

**Google:** semua tes Google memakai **penyedia tiruan** (kunci RSA lokal menandatangani ID token; endpoint token dan JWKS di-mock). Kunci OAuth sudah terisi dan pengalihan ke Google berhasil, tetapi **masuk dengan akun Google sungguhan sampai selesai belum dilakukan** (lihat panduan uji manual di `docs/student-accounts.md`).

## 6. Matriks skenario wajib

| Skenario | Bukti |
|---|---|
| SMP, Google pribadi diizinkan, kode valid → Connect, satu akun, satu tautan | `student_accounts.sql`, `google.test.ts` |
| SMA, Google institusi → Rise, login berikutnya tanpa kode | `student_accounts.sql`, `google.test.ts` |
| Gmail dilarang / domain salah → tolak, ganti akun, kode belum terpakai | `student_accounts.sql`, `google.test.ts` |
| Kode salah, dibatalkan, kedaluwarsa, dipakai ulang | `student_accounts.sql`, `alternate_login.sql`, `school_transfer.sql` |
| Dua Google, satu kode bersamaan → satu berhasil | kunci baris + `unique (issuer, subject)`; uji berurutan di SQL. Uji paralel dua sesi: `npm run test:race` (lulus, semua di-rollback) |
| Google milik siswa lain → tidak digabung | `student_accounts.sql`, `profile_login_methods.sql` |
| Persetujuan tertunda / akun ditangguhkan → tanpa akses kelas | `student_accounts.sql`, `google.test.ts` |
| Sesi aktivasi meminta data profil → ditolak | `google.test.ts` (requireRole menolak) |
| Siswa tanpa Google → aktivasi nama pengguna + kata sandi | `alternate_login.sql`, `alternate-login.test.ts` |
| Kartu SD saja / PIN di perangkat baru → tanpa sesi | `alternate-login.test.ts`, `classroom_sessions.sql` |
| Impor ulang / pindah → tanpa duplikasi, izin lama berakhir | `school_admin.sql`, `school_transfer.sql` |
| Admin lintas sekolah / jenjang lain → ditolak server | `school_admin.sql`, `school_staff.sql`, `role_authorization.sql`, `akun-siswa.spec.ts` |
| Logout di komputer bersama lalu Kembali → tanpa data | `masuk.spec.ts`, `staf.spec.ts` (sesi kelas habis) |

## 7. Uji manual

Jalankan `npm run dev`, buka `http://localhost:3000`. Akun demo ada di `.env.demo.local`; kode aktivasi fiktif ada di `supabase/.demo-codes.local.txt`. Isi `SUPABASE_SERVICE_ROLE_KEY` dulu untuk langkah SD/SMP/SMA.

**Admin sekolah:** masuk sebagai Guru BK → `/sekolah/akun-siswa` → aktifkan verifikasi dua langkah (pindai QR) → pilih SMP Mentari. Coba: impor `.xlsx` atau CSV (pratinjau → simpan), terbitkan kode aktivasi (tampil sekali), atur Kebijakan login, catat persetujuan, buat kode staf wali kelas di **Staf**. Ganti `?sekolah=` ke ID sekolah lain → tidak ada data.

**SMP** (dewi050): `/aktivasi` → Nama pengguna → kode → buat kata sandi → masuk ke Connect. Keluar, masuk lagi dengan nama pengguna dan kata sandi. Profil → Cara masuk → verifikasi kata sandi. Dengan Google aktif: bima031 → Masuk dengan Google → kode → konfirmasi.

**SMA** (eka061): seperti SMP, beranda Rise. Google sekolah (citra042) perlu domain Workspace uji di Kebijakan login dan email sekolah yang cocok.

**SD** (alya017): `/aktivasi` → SD bersama pendamping → kode → PIN 6 angka → perangkat ini terdaftar → masuk dengan nama pengguna dan PIN. Di peramban lain (jendela penyamaran) PIN benar tidak membuka sesi; muncul angka pasangan → guru menyetujui di Komputer kelas → Mulai → sesi berakhir otomatis.

**Pindah sekolah:** admin mengakhiri keanggotaan siswa aktif → impor siswa yang sama di sekolah lain + kode aktivasi → siswa masuk dengan akun lama → `/status` → Pindah sekolah → kode → konfirmasi.

**Pendaftaran sekolah:** akun guru → `/daftar-sekolah`; akun Pemerintah Supervisor → `/verifikasi-sekolah` (wajib MFA; pendaftar dan verifikator harus akun berbeda).

## 8. Batasan dan risiko

- Google sungguhan, alur kunci layanan (service role), MFA, dan komputer kelas belum diuji ujung ke ujung dengan konfigurasi lengkap.
- Kata sandi disimpan oleh Supabase Auth (bcrypt), bukan Argon2id; perlu ditinjau.
- Sesi komputer kelas berakhir di server lewat pemeriksaan peran dan di proxy; token akses yang sudah terbit tetap sah secara teknis sampai kedaluwarsa untuk RPC yang tidak memeriksa peran.
- Reset MFA staf masih manual lewat Supabase Dashboard.
- Uji konkurensi dua Google pada satu kode kini otomatis (`npm run test:race`).
- Tidak ada pengiriman pesan, kemitraan lembaga, atau data nyata. Jangan dipakai untuk data anak sungguhan.
