# Arsitektur

## Gambaran umum

SAVORA adalah satu aplikasi Next.js (App Router) yang di-hosting di Vercel, dengan Supabase sebagai database, autentikasi, dan penyimpanan.

```
Browser (pelajar / sekolah / pemerintah / moderator)
   │
   ▼
Next.js di Vercel
   ├─ Server Components   membaca data lewat RPC Supabase dengan sesi pengguna
   ├─ Server Actions      validasi input (zod) lalu memanggil RPC
   └─ proxy.ts            menyegarkan sesi dan menjaga rute per peran
   │
   ▼
Supabase
   ├─ Auth                email/kata sandi, Google (OIDC), MFA TOTP untuk staf
   ├─ schema public       fungsi RPC yang boleh dipanggil klien
   └─ schema private      tabel data; RLS aktif tanpa akses langsung dari klien
```

## Prinsip

- **Server dulu.** Halaman memakai Server Components. Komponen klien hanya untuk bagian yang memang interaktif (kuis, pemindai QR, menu).
- **Database yang memutuskan hak akses.** Setiap fungsi RPC memeriksa `auth.uid()` dan penugasan di tabel privat, misalnya keanggotaan sekolah, keanggotaan pemerintah, atau petugas yang ditugaskan ke rujukan. Peran yang dipilih di layar dan metadata JWT tidak dipakai sebagai dasar izin.
- **Tabel tidak dibuka ke klien.** Tabel sensitif berada di schema `private`. Klien hanya bisa memanggil fungsi `SECURITY DEFINER` dengan `search_path` kosong.
- **Satu status kasus untuk semua pihak.** Sekolah dan Pusat Perlindungan memperbarui status kasus yang sama. Setiap perubahan tercatat di `private.case_status_history` (hanya-tambah) dan tampil sebagai riwayat koordinasi.

## Alur perlindungan

1. Pelajar mengirim laporan (`/lapor`, atau versi aplikasi SD/SMP/SMA).
2. Tim penerimaan memilih jalur: sekolah, atau peninjau independen bila ada konflik kepentingan.
3. Sekolah menangani kasus: status, penilaian risiko, catatan internal, dan pesan untuk pelapor.
4. Bila perlu, sekolah merujuk kasus ke Pusat Perlindungan (`refer_case`).
5. Supervisor pemerintah menugaskan petugas (`government_assign_officer`). Petugas lalu memperbarui kasus (`gov_update_case`, `set_case_risk`, `add_case_internal_note`, `gov_request_info`).
6. Sekolah dan petugas melihat riwayat yang sama (`case_timeline`). Pelapor hanya melihat pesan yang memang ditujukan kepadanya.

Rincian fungsi dan transisi status ada di [protection-workflow.md](protection-workflow.md).
