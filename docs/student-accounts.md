# Akun siswa, identitas login, dan aktivasi (SAVORA v2)

Status per 15 Desember 2026:
- Migrasi 08–18 **sudah diterapkan** ke proyek demo `savora` (08–10 dan 18 pada 16 Des 2026).
- `supabase/tests/student_accounts.sql` dan `role_authorization.sql` lulus di proyek demo (keduanya rollback; jumlah baris sekolah dan undangan tetap 0 setelahnya).
- Tahap 3 (Google) selesai ditulis dan diuji dengan **provider tiruan** saja. Google sungguhan belum diverifikasi karena `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SAVORA_AUTH_SECRET`, dan `SUPABASE_SERVICE_ROLE_KEY` belum diisi.
- Aktivasi username, PIN SD, dan portal impor sekolah belum dibangun.

## Migrasi 20261215000011_student_accounts.sql

Aditif. Tidak menghapus tabel, baris, atau fungsi lama.

| Objek | Fungsi |
|---|---|
| `private.schools`, `school_classes`, `school_students` | Sekolah, kelas per jenjang dan tahun ajaran, siswa lokal (`school_id + local_code` unik, kode disimpan sebagai teks) |
| `private.accounts` | Akun internal dengan ID stabil; menjadi `auth.users.id` saat metode login pertama diaktifkan |
| `private.student_memberships` | Riwayat keanggotaan; constraint `one_active_membership` menolak dua periode aktif yang bertumpuk; kelas wajib di sekolah yang sama |
| `private.login_identities` | Metode login; `(issuer, subject)` unik permanen sehingga satu Google hanya untuk satu akun |
| `private.login_policies` | Google pribadi dan institusi terpisah per sekolah dan jenjang; tanpa kebijakan = hanya username |
| `private.consents`, `invitations`, `student_cards`, `devices`, `staff_assignments`, `guardian_links` | Persetujuan, kode (hash SHA-256), kartu, perangkat, penugasan staf, relasi wali |
| `private.auth_attempts`, `identity_conflicts` | Pembatasan percobaan dan antrean konflik untuk peninjauan manusia |
| `private.account_status()` | Satu sumber status: `active`, `legacy`, `suspended`, `pending`, `no_membership`, `multiple`, `school_unverified`, `consent_pending` |
| `public.svc_*` | Hanya `service_role`: cek dan klaim kode, resolusi identitas Google, target login username, pembatasan percobaan |
| `public.my_student_status()` | Siswa membaca statusnya sendiri |
| `public.my_experience_roles()` | Kontrak sama; siswa model baru mendapat peran hanya dari tepat satu keanggotaan aktif, sekolah terverifikasi, dan persetujuan `student_data` |

Kompatibilitas: setiap pengguna dengan peran `student` lama mendapat baris `accounts` dengan ID yang sama. Akun demo lama tetap memakai `student_profiles` selama tidak memiliki keanggotaan model baru.

Klaim kode (`svc_claim_google_activation`) berjalan dalam satu transaksi: undangan dikunci `FOR UPDATE`, semua syarat diperiksa ulang, akun harus masih `provisioned`, identitas ditautkan, kode ditandai terpakai, audit ditulis. Penolakan (Google pribadi dilarang, domain atau email salah, persetujuan tertunda) tidak mengonsumsi kode.

### Membatalkan migrasi 11

Hanya pada database demo, setelah persetujuan eksplisit, dan setelah memastikan tidak ada data yang ingin disimpan:

```sql
begin;
-- Kembalikan my_experience_roles ke versi migrasi 20261214000004 (salin definisinya dari file itu).
drop function if exists public.my_student_status(), public.svc_note_attempt(text, text, integer, integer),
  public.svc_resolve_google_identity(text, text), public.svc_check_activation(text, text, text, text, boolean, text),
  public.svc_claim_google_activation(text, text, text, text, text, boolean, text),
  public.svc_claim_username_activation(text), public.svc_release_username_claim(uuid, uuid),
  public.svc_username_login_target(text);
drop function if exists private.check_activation(text, text, text, text, boolean, text, boolean),
  private.account_status(uuid), private.current_login_policy(uuid, text),
  private.consent_granted(uuid, text), private.active_memberships(uuid),
  private.audit_as(uuid, text, text, uuid, jsonb);
drop table if exists private.identity_conflicts, private.auth_attempts, private.guardian_links,
  private.staff_assignments, private.devices, private.student_cards, private.invitations,
  private.consents, private.login_policies, private.login_identities, private.student_memberships,
  private.school_students, private.school_classes, private.accounts, private.schools;
commit;
```

Baris `audit_log` yang ditulis migrasi ini bersifat append-only dan tetap tersimpan.

## Tes SQL

`supabase/tests/student_accounts.sql` (berakhir rollback) memeriksa: identitas tak dikenal tidak dibuat, kode salah atau dipakai ulang ditolak, Google pribadi dilarang, domain atau email institusi salah, kode tidak hangus saat ditolak, satu penautan untuk SMP, login berikutnya tanpa kode, SMA dengan Google institusi, identitas milik siswa lain tidak dipindahkan, persetujuan tertunda, sekolah belum terverifikasi, klaim dan pelepasan username, batas percobaan, keanggotaan bertumpuk, dan kelas lintas sekolah.

Uji bersamaan "dua Google, satu kode" perlu dua sesi `psql` paralel: jalankan `begin; select public.svc_claim_google_activation(...)` di sesi A tanpa commit, lalu panggilan yang sama dengan `subject` berbeda di sesi B (akan menunggu), commit A, dan pastikan B mengembalikan `invalid_code`.

## Rute (Tahap 2)

| Rute | Perilaku |
|---|---|
| `/` | Sesi valid → beranda sesuai status dan peran; selain itu **pilih jenjang** (SD, SMP, SMA, plus tautan guru/staf). Setelah keluar kembali ke sini (`/?keluar=1`) |
| `/masuk?jenjang=sd\|smp\|sma` | Masuk khusus jenjang: SD nama pengguna + PIN dan kartu (tanpa Google); SMP Google (masuk atau daftar sendiri) + nama pengguna; SMA Google + nama pengguna. Memilih jenjang hanya navigasi; akses tetap diputuskan server |
| `/masuk`, `/login` | Formulir masuk umum semua cara (tujuan pesan galat dan tautan lama; ada tautan **Pilih jenjang**) |
| `/play`, `/connect`, `/rise` | Memeriksa peran di server lalu membuka `/sd/app`, `/smp/app`, `/sma/app` |
| `/status` | Status keanggotaan tertunda, ganda, ditangguhkan, atau belum disetujui |
| `/aktivasi`, `/pulihkan`, `/masuk/kartu`, `/pasang` | Pilihan aktivasi, panduan pemulihan, pemindai (belum aktif), pemasangan satu SAVORA |
| `/tentang` | Halaman pengenalan yang sebelumnya ada di `/` |
| `/auth/google` | Saat ini gagal tertutup ke `/masuk?galat=google-belum-aktif` |

Login nama pengguna memerlukan `SUPABASE_SERVICE_ROLE_KEY` di server dan migrasi 11. Akun PIN SD ditolak sampai bukti perangkat terdaftar dibangun. Akun demo lama tetap masuk dengan email di kolom nama pengguna.

## Tahap 3: Masuk dengan Google

Alur: `POST /auth/google` → Google (state, nonce, PKCE S256, `prompt=select_account`) → `GET /auth/google/callback` → server menukar kode, memverifikasi ID token (RS256 dengan kunci Google, penerbit, audience, kedaluwarsa, iat, nonce), lalu membuang token Google.

| Kondisi | Hasil |
|---|---|
| Identitas `(issuer, sub)` sudah tertaut, akun tidak ditangguhkan | Sesi siswa dibuka, `/` mengarahkan ke `/connect`, `/rise`, atau `/status`; tanpa kode |
| Tertaut tetapi ditangguhkan atau dicabut | Tidak ada sesi, `/masuk?galat=akun-nonaktif` |
| Belum tertaut | Cookie sesi aktivasi bertanda tangan (15 menit), bukan sesi Supabase; `/aktivasi/google` |
| Batal di Google, state salah, atau transaksi kedaluwarsa | Kembali ke `/masuk` dengan pesan; tidak ada sesi |

`/aktivasi/google`: tampilkan akun Google terpilih, **Ganti akun Google** (membatalkan sesi aktivasi lama dan memulai ulang), kolom kode, **Lanjutkan** (memeriksa hash kode tanpa mengonsumsinya, dibatasi 5 percobaan per identitas dan 30 per alamat per 15 menit), lalu konfirmasi **Hubungkan akun ini** yang menjalankan `svc_claim_google_activation`. Tombol dinonaktifkan selama proses untuk mencegah kiriman ganda. Setelah berhasil, sesi aktivasi dihapus dan sesi siswa dibuat untuk akun yang sudah disediakan sekolah (`auth.users.id = accounts.id`, alamat internal `.invalid`, token sekali pakai ditukar di server).

Konfigurasi (isi sendiri di `.env.local`, jangan dikomit):

```
GOOGLE_CLIENT_ID=...apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=...
SAVORA_AUTH_SECRET=<minimal 32 karakter acak>
SUPABASE_SERVICE_ROLE_KEY=...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Daftarkan `http://localhost:3000/auth/google/callback` sebagai Authorized redirect URI di Google Cloud Console.

### Uji manual dengan Google sungguhan (belum dilakukan)

1. Siapkan data fiktif: sekolah terverifikasi, kelas SMP, akun `provisioned`, keanggotaan aktif, persetujuan `student_data` dan `personal_google`, kebijakan `allow_personal_google`, dan undangan berisi hash kode.
2. Buka `/`, pilih **Masuk dengan Google**, pilih Gmail uji, masukkan kode, konfirmasi. Harus terbuka Connect.
3. Keluar, masuk lagi dengan Google yang sama: langsung Connect tanpa kode.
4. Ulangi dengan Gmail lain dan kode yang sama: ditolak, tidak ada penautan baru.
5. Untuk SMA: kebijakan `allow_institution_google` dengan domain Workspace uji dan `school_email` yang sama dengan akun Workspace tersebut.

Batas yang diketahui: siswa model baru belum memiliki `student_profiles`, sehingga fitur belajar dan perlindungan lama yang membaca tabel itu belum terbuka untuk mereka. Akun yang dibuat lewat aktivasi juga belum ditandai `demo_accounts`.

## Data demo v2 (proyek `savora`)

`node scripts/seed-v2-demo.mjs` membuat `supabase/.seed-v2.local.sql` dan `supabase/.demo-codes.local.txt` (keduanya di-gitignore). Isinya tiga sekolah fiktif terverifikasi (SMP Mentari, SMA Samudra, SD Pelangi), enam siswa (`bima031`, `dewi050`, `citra042`, `eka061`, `alya017`, `raka018`), kebijakan login (SMP: Google pribadi; SMA: Google institusi `sekolah.example`), persetujuan, kode aktivasi 30 hari, dan satu kartu QR untuk `alya017`. Database hanya menyimpan hash kode. Menjalankan ulang skrip mengganti kode yang belum terpakai.

Untuk menguji Google institusi dengan akun Workspace sungguhan, ganti `institution_domains` SMA Samudra dan `school_email` Citra ke domain dan alamat uji Anda.

## Tahap 4: jalur tanpa Google (migrasi 12)

`20261215000012_alternate_login.sql` **sudah diterapkan** ke proyek demo `savora`; `alternate_login.sql`, `student_accounts.sql`, dan `role_authorization.sql` lulus setelahnya.

| Rute | Fungsi |
|---|---|
| `/aktivasi/nama-pengguna` | SMP/SMA: kode → menampilkan nama pengguna → buat kata sandi (min. 10 karakter). Jika kata sandi gagal disimpan, kode dilepas |
| `/aktivasi/sd` | SD bersama pendamping: nama pengguna + kode + konfirmasi pendamping + PIN 6 angka. Mendaftarkan perangkat ini |
| `/aktivasi/perangkat` | Perangkat baru untuk akun SD aktif, dengan kode perangkat dari sekolah |
| `/masuk` | Nama pengguna + PIN (SD) atau kata sandi (SMP/SMA). PIN benar di perangkat baru → diminta mendaftarkan perangkat, tanpa sesi |
| `/masuk/kartu` | Pindai QR kartu (BarcodeDetector). Kartu hanya menggantikan nama pengguna; PIN dan perangkat terdaftar tetap wajib. Tanpa kamera → kembali ke nama pengguna |
| `/pulihkan/kode` | Kode reset sekali pakai: PIN baru (perangkat lain dicabut) atau kata sandi baru (kode dilepas bila gagal). Semua sesi lama diakhiri |
| `/profil/perangkat` | Daftar dan cabut perangkat, keluar dari semua perangkat |

Keamanan:
- PIN di-hash dengan scrypt (N=32768, salt unik) di server; lima PIN salah mengunci 15 menit.
- Bukti perangkat berupa cookie HttpOnly acak; database menyimpan hash-nya per akun, sehingga satu HP keluarga bisa dipakai beberapa saudara.
- Kata sandi disimpan oleh Supabase Auth (bcrypt), bukan Argon2id seperti saran dokumen v2; catat sebagai keputusan yang perlu ditinjau.
- Halaman bersesi dikirim dengan `Cache-Control: private, no-store`. Setelah keluar, `/masuk?keluar=1` mengirim `Clear-Site-Data: "cache", "storage"`; cookie perangkat dipertahankan.
- Komputer kelas (sesi sementara disetujui guru) belum dibangun dan dinyatakan nonaktif di `/aktivasi`.
- `svc_prepare_account_login` memberi akun baru peran `student` lama dan, hanya bila `demo_mode = true`, tanda `demo_accounts`. `is_sd_student` dan `can_socialize` kini juga menerima keanggotaan model baru yang aktif; keanggotaan yang berakhir langsung kehilangan akses.

### Membatalkan migrasi 12

```sql
begin;
drop function if exists public.svc_preview_username_activation(text), public.svc_claim_sd_activation(text, text, text, text, text),
  public.svc_register_device(text, text, text, text), public.svc_pin_login_target(text, text, text),
  public.svc_record_pin_result(uuid, boolean, text), public.svc_reset_pin(text, text, text, text, text),
  public.svc_claim_password_reset(text, text), public.svc_release_password_reset(uuid, uuid),
  public.svc_revoke_sessions(uuid), public.svc_prepare_account_login(uuid), public.my_devices(), public.revoke_my_device(uuid),
  private.open_invitation(text, text, boolean), private.valid_hash(text);
-- Kembalikan private.is_sd_student dari migrasi 20261214000007 dan private.can_socialize dari 20261214000000.
drop table if exists private.pin_credentials;
alter table private.devices drop constraint if exists devices_account_token;
drop index if exists private.devices_token;
alter table private.devices add constraint devices_token_hash_key unique (token_hash); -- gagal jika token dipakai beberapa akun
commit;
```

## Tahap 5: portal admin sekolah (migrasi 13)

`20261215000013_school_admin.sql` (**sudah diterapkan** ke proyek demo `savora`; `supabase/tests/school_admin.sql` lulus sesudahnya, di-rollback). Akun guru demo (Guru BK) adalah admin SMP Fiktif Mentari dan SMA Fiktif Samudra, sengaja tidak untuk SD Fiktif Pelangi.

Rute di portal sekolah (menu **Akun siswa**):

| Rute | Fungsi |
|---|---|
| `/sekolah/akun-siswa` | Daftar siswa: kode, kelas, nama pengguna, status, cara masuk, persetujuan, kode terbuka; terbitkan atau batalkan kode aktivasi, reset, dan perangkat; akhiri keanggotaan (pindah, lulus, keluar) |
| `/sekolah/akun-siswa/impor` | Impor CSV: pratinjau jumlah baru, diperbarui, tetap, dan gagal dengan nomor baris dan saran; konfirmasi; impor ulang tanpa duplikasi; kenaikan kelas menutup periode lama |
| `/sekolah/akun-siswa/kebijakan` | Kebijakan SMP dan SMA terpisah: nama pengguna, Google pribadi, Google sekolah dan domainnya |

Aturan:
- Hak admin hanya dari `private.staff_assignments` (peran `school_admin`, sekolah terverifikasi, periode aktif). Metadata klien tidak berpengaruh.
- Setiap fungsi `admin_*` memeriksa sekolah tersebut; penolakan dicatat sebagai `school_access_denied` di audit dan dikembalikan tanpa membuka data.
- Berkas CSV dibaca di peramban dan dikirim sebagai teks; server tidak menyimpan berkas mentah. Kolom NIK, alamat, tanggal lahir, PIN, atau kata sandi ditolak. Excel `.xlsx` dibaca langsung di peramban (lembar pertama, lihat Tahap 8); CSV UTF-8 dengan pemisah koma atau titik koma juga diterima.
- Kode dibuat di server, ditampilkan sekali ke admin, disimpan sebagai hash; menerbitkan kode baru membatalkan kode lama dengan tujuan yang sama.
- Persetujuan `student_data` dicatat saat impor (kotak konfirmasi) atau per siswa; tanpa itu aktivasi ditahan. Izin Google pribadi dicatat per siswa.
- Mengakhiri keanggotaan mencabut akses kelas, Google sekolah, kode terbuka, dan sesi; progres pribadi tetap, laporan dan catatan konseling tidak dipindahkan.
- Siswa yang masih aktif di sekolah lain tidak dipindahkan otomatis; impor dihentikan dan konflik dicatat untuk peninjauan.

Pendaftaran sekolah, MFA, dan peran staf lain dibangun di Tahap 8; penautan Google dari Profil di Tahap 6; siswa pindahan di Tahap 7.

### Membatalkan migrasi 13

```sql
begin;
drop function if exists public.admin_my_schools(), public.admin_school_overview(uuid),
  public.admin_import_students(uuid, jsonb, boolean, boolean), public.admin_issue_code(uuid, uuid, text, text, integer),
  public.admin_revoke_code(uuid, uuid, text), public.admin_set_consent(uuid, uuid, text, boolean),
  public.admin_set_login_policy(uuid, text, boolean, boolean, text[], boolean), public.admin_end_membership(uuid, uuid, text),
  private.is_school_admin(uuid), private.deny(uuid, text), private.school_owns_account(uuid, uuid), private.new_username();
commit;
```

## Tahap 6: cara masuk dari Profil (migrasi 14)

`20261215000014_profile_login_methods.sql` (**sudah diterapkan** ke proyek demo `savora`; `supabase/tests/profile_login_methods.sql` lulus sesudahnya, di-rollback).

Rute `/profil/masuk` (tautan "Cara masuk" di profil SD, SMP, SMA dan di halaman perangkat):

- Daftar cara masuk aktif tanpa rahasia; email Google disamarkan (`an•••@gmail.com`).
- **Verifikasi ulang** wajib sebelum mengubah apa pun: kata sandi saat ini (diperiksa dengan klien sementara, sesi tambahannya langsung diakhiri, dibatasi 5 percobaan per 15 menit) atau masuk ulang dengan Google yang sudah tertaut ke akun ini. Buktinya cookie bertanda tangan `savora_verifikasi`, 5 menit, terikat ke ID akun.
- **Hubungkan Google**: tombol mengirim `tujuan=tautkan` ke `/auth/google`; server menolak tanpa sesi atau tanpa verifikasi ulang. Transaksi OIDC membawa tujuan dan ID akun dari sesi server. Di callback, sesi peramban harus masih akun yang sama dan verifikasi masih berlaku; lalu `svc_link_google` menerapkan aturan yang sama dengan aktivasi pertama (jenjang, izin Google pribadi + persetujuan, domain institusi + email sekolah terverifikasi). Callback ini tidak pernah membuka sesi baru.
- Google milik akun lain tidak dipindahkan; konflik dicatat di `identity_conflicts`.
- **Lepas Google** hanya jika ada cara masuk lain yang aktif (`last_method` ditolak). Baris dicabut, bukan dihapus, sehingga identitas itu tidak bisa diklaim akun lain; akun yang sama boleh menautkannya lagi.
- **Tambah kata sandi** untuk akun yang hanya memakai Google, jika kebijakan sekolah mengizinkan nama pengguna. Cara masuk dicatat dulu, kata sandi disimpan di Supabase Auth, dan dibatalkan (`svc_release_password_login`) bila penyimpanan gagal atau kata sandi lemah.
- SD tidak memakai Google; halaman hanya menjelaskan reset PIN lewat sekolah. Keanggotaan berakhir atau tertunda: tidak ada perubahan.

Tes: `supabase/tests/profile_login_methods.sql` (SQL), `tests/profile-login.test.ts` (14 tes, provider Google tiruan), `tests/e2e/profil-masuk.spec.ts`.

Alur siswa pindahan dibangun di Tahap 7.

### Membatalkan migrasi 14

```sql
begin;
drop function if exists public.my_login_methods(), public.my_login_options(),
  public.svc_google_belongs_to(uuid, text, text), public.svc_has_password_login(uuid),
  public.svc_link_google(uuid, text, text, text, text, boolean, text), public.svc_unlink_google(uuid, uuid),
  public.svc_add_password_login(uuid), public.svc_release_password_login(uuid);
commit;
```
Data `login_identities` yang dibuat lewat Profil tetap ada dan tetap berlaku untuk masuk.

## Tahap 7: pindah sekolah atau naik jenjang (migrasi 15)

`20261215000015_school_transfer.sql` (**sudah diterapkan** ke proyek demo `savora`; `supabase/tests/school_transfer.sql` lulus sesudahnya, di-rollback).

Prosedur (ID akun tetap, tidak ada akun ganda):
1. Sekolah lama: **Akun siswa → Akhiri keanggotaan** (pindah/lulus). Google sekolah lama, kode terbuka, dan sesi dicabut.
2. Sekolah baru: impor siswa seperti biasa dan terbitkan kode aktivasi. Impor membuat akun *placeholder* berstatus `provisioned`; sekolah tidak mencari data sekolah lain.
3. Siswa masuk dengan akun lamanya → `/status` menampilkan "Pindah sekolah? Hubungkan akun lamamu" → `/pindah` → masukkan kode → pratinjau (sekolah, jenjang, cara masuk yang akan dilepas) → konfirmasi.
4. Dalam satu transaksi: baris siswa, keanggotaan, dan persetujuan dari sekolah baru dipindah ke akun lama; kode dipakai; kode lain dan kartu placeholder dicabut; placeholder ditutup (`closed`, nama pengguna dilepas); audit `account_transferred`.

Aturan:
- Kode hanya diterima untuk placeholder yang belum pernah dipakai masuk; akun aktif lain tidak bisa diambil alih.
- Akun lama harus aktif dan tidak lagi terdaftar di mana pun (`still_enrolled`). Kembali ke sekolah yang sudah mengenal akun ini, bentrok periode, atau SD tanpa PIN → `needs_review` (dicatat di `identity_conflicts` bila bentrok).
- Cara masuk yang tidak diizinkan kebijakan sekolah baru dilepas (mis. Gmail pribadi di SMA yang hanya memakai Google sekolah). Bila tidak ada yang tersisa, siswa wajib membuat kata sandi di langkah yang sama; kata sandi disimpan dulu, baru menjadi cara masuk di dalam transaksi pindah.
- Progres pribadi tetap di akun. Catatan konseling dan laporan sekolah lama tidak dipindahkan.
- Langkah antara pratinjau dan konfirmasi disimpan di cookie bertanda tangan `savora_pindah` (15 menit) yang hanya berisi hash kode dan ID akun.

Tes: `supabase/tests/school_transfer.sql`, `tests/school-transfer.test.ts` (8 tes), `tests/e2e/profil-masuk.spec.ts`.

### Membatalkan migrasi 15

```sql
begin;
drop function if exists public.svc_preview_transfer(uuid, text), public.svc_transfer_account(uuid, text, boolean),
  private.transfer_plan(uuid, text, boolean);
commit;
```
Perpindahan yang sudah terjadi tidak dibalik otomatis.

## Tahap 8: staf sekolah, MFA, pendaftaran sekolah, impor Excel (migrasi 16)

`20261215000016_school_staff_mfa.sql` (**sudah diterapkan** ke proyek demo `savora`; `school_staff.sql` dan `school_admin.sql` lulus sesudahnya, di-rollback). Akun demo Pemerintah Supervisor adalah verifikator sekolah.

**MFA wajib untuk staf.** Semua fungsi staf dan verifikator memerlukan sesi Supabase `aal2` (TOTP). Tanpa itu jawabannya `mfa_required` (dicatat `school_mfa_required`) dan portal menampilkan ajakan ke `/keamanan`:
- belum punya faktor → **Mulai** → pindai QR (atau ketik kunci) → masukkan 6 angka → sesi naik ke `aal2`;
- sudah punya faktor → masukkan 6 angka setiap masuk.
Proyek Supabase harus mengaktifkan MFA TOTP (Authentication → Multi-Factor; aktif secara bawaan). Reset faktor yang hilang dilakukan operator lewat Supabase Dashboard (Authentication → Users → hapus faktor).

**Peran staf** (hanya dari `staff_assignments` sekolah terverifikasi):

| Peran | Lihat siswa | Kode aktivasi | Kode reset/perangkat | Komputer kelas | Impor, kebijakan, persetujuan, akhiri keanggotaan, staf |
|---|---|---|---|---|---|
| Admin sekolah | semua | ya | ya | ya | ya |
| Wali kelas | kelasnya | kelasnya | kelasnya | kelasnya | tidak |
| Petugas pemulihan | semua | tidak | ya | tidak | tidak |

- Admin membuat **kode staf** di `/sekolah/akun-siswa/staf` (sekali tampil, 7 hari, hash). Guru masuk dengan akun gurunya, buka `/gabung-staf`, memasukkan kode, lalu diarahkan ke MFA. Akun siswa ditolak.
- Admin bisa mengakhiri penugasan staf lain (tidak untuk dirinya sendiri). Penugasan aktif juga memberi peran `school` untuk membuka portal.

**Pendaftaran sekolah.** Akun non-siswa membuka `/daftar-sekolah` (nama, nomor pokok 8 angka fiktif, jenjang, jabatan, pernyataan data fiktif). Satu pendaftaran menunggu per akun. Verifikator platform (`private.platform_verifiers`, wajib MFA) memutuskan di `/verifikasi-sekolah`: setuju → sekolah `verified` dibuat dan pendaftar menjadi admin pertama; tolak → catatan wajib. Verifikator tidak bisa memutus pendaftarannya sendiri. Tidak ada lembaga sungguhan yang dihubungi.

**Impor Excel.** `.xlsx` dibaca di peramban tanpa pustaka tambahan (ZIP + `DecompressionStream`), lembar pertama, lalu diperiksa parser yang sama dengan CSV. `.xls` lama ditolak dengan saran. Batas 2 MB berkas, 8 MB hasil ekstraksi.

Tes: `supabase/tests/school_staff.sql`, `tests/xlsx.test.ts`, `tests/e2e/staf.spec.ts`.

### Membatalkan migrasi 16

Mengembalikan fungsi ke versi migrasi 13 dan 11 (tanpa MFA, admin saja), lalu menghapus objek baru:
```sql
begin;
drop function if exists public.admin_list_staff(uuid), public.admin_invite_staff(uuid, text, uuid, text),
  public.admin_revoke_staff_invite(uuid, uuid), public.admin_end_staff(uuid, uuid), public.staff_redeem_invite(text),
  public.school_register(text, text, text[], text), public.my_school_registrations(),
  public.verifier_registrations(), public.verifier_decide(uuid, boolean, text), public.am_i_verifier();
-- Lalu jalankan ulang dari 20261215000013_school_admin.sql bagian: private.is_school_admin, private.deny,
-- public.admin_my_schools, public.admin_school_overview, public.admin_issue_code, public.admin_revoke_code;
-- dan dari 20261215000011_student_accounts.sql: public.my_experience_roles.
drop function if exists private.staff_may(uuid, uuid, text), private.homeroom_classes(uuid), private.staff_role(uuid),
  private.mfa_ok(), private.is_student_account(uuid), private.is_verifier();
drop table if exists private.staff_invitations, private.school_registrations, private.platform_verifiers;
commit;
```
Jalankan migrasi 17 rollback lebih dulu bila sudah diterapkan. Penugasan staf yang dibuat lewat kode staf tetap ada di `staff_assignments`; hapus manual bila perlu.

## Tahap 9: sesi komputer kelas bersama (migrasi 17)

`20261215000017_classroom_sessions.sql` (**sudah diterapkan** ke proyek demo `savora`; `classroom_sessions.sql` lulus sesudahnya, di-rollback).

Alur (SD):
1. Di komputer kelas, siswa masuk dengan nama pengguna/kartu + PIN. PIN benar tetapi perangkat belum terdaftar → tidak ada sesi; dibuat permintaan dan layar `/masuk/kelas` menampilkan **angka pasangan 4 digit** (memeriksa ulang tiap 5 detik).
2. Wali kelas siswa itu atau admin (dengan MFA) membuka **Akun siswa → Komputer kelas**, mencocokkan angka dan siswanya, lalu **Setujui** (30–120 menit) atau **Tolak**.
3. Siswa menekan **Mulai**. Sesi Supabase dibuat dan diikat ke `session_id`-nya. Perangkat tidak didaftarkan.
4. Setelah waktu habis: `my_experience_roles` kosong dan `my_student_status` = `session_expired` (server menolak), proxy mengeluarkan sesi dan menghapus cache serta penyimpanan situs, lalu `/masuk?galat=sesi-kelas`. Guru bisa **Akhiri sekarang** (sesi Supabase dihapus).

Aturan: permintaan hanya diklaim oleh peramban yang membuatnya (rahasia acak di cookie HttpOnly, hanya hash di database); berlaku 10 menit; maksimal 6 per jam per siswa; hanya SD. PIN benar di perangkat asing tidak lagi dihitung sebagai percobaan gagal (kunci 5× tetap untuk PIN salah). SMP/SMA memakai kata sandi atau Google di komputer mana pun; logout + Clear-Site-Data tetap berlaku.

Tes: `supabase/tests/classroom_sessions.sql`, `tests/alternate-login.test.ts`, `tests/e2e/staf.spec.ts`.

### Membatalkan migrasi 17

```sql
begin;
drop function if exists public.staff_classroom_requests(uuid), public.staff_decide_classroom(uuid, uuid, boolean, integer),
  public.staff_end_classroom(uuid, uuid), public.svc_request_classroom_session(uuid, text, text),
  public.svc_classroom_status(uuid, text), public.svc_claim_classroom_session(uuid, text),
  public.svc_bind_classroom_session(uuid, text, uuid);
-- Jalankan ulang public.my_student_status dari migrasi 11 dan public.my_experience_roles dari migrasi 16.
drop function if exists private.classroom_session_over(), private.may_approve_classroom(uuid, uuid),
  private.classroom_open(private.classroom_requests);
drop table if exists private.classroom_requests;
commit;
```


## Tahap 10: kartu QR siswa SD (migrasi 18)

`20261216000018_student_cards_admin.sql` (**sudah diterapkan** ke proyek demo pada 16 Des 2026; `supabase/tests/student_cards.sql` lulus sebelum dan sesudah diterapkan).

- `admin_issue_card(sekolah, akun, hash_token)`: hanya staf yang boleh menerbitkan kode perangkat SD (admin, petugas pemulihan, wali kelas siswa itu) dengan MFA; hanya akun SD yang aktif. Kartu lama otomatis dicabut. Tercatat di audit.
- `admin_revoke_card(sekolah, akun)` dan `admin_card_status(sekolah)` (hanya daftar akun yang punya kartu aktif, tanpa token).
- Portal: **Akun siswa → Daftar siswa**, kolom kode, tombol **Buat kartu QR** / **Kartu baru** / **Cabut**. QR berisi `savora-kartu:<token acak>`, ditampilkan sekali, lalu **Cetak kartu** membuka halaman cetak ukuran kartu (85,6 × 54 mm). Hanya hash SHA-256 token yang disimpan.
- Pemindai `/masuk/kartu`: memakai BarcodeDetector bila ada (Chrome/Android), selain itu jsQR (iPhone Safari, Firefox). Kartu tetap tidak membuka akun tanpa PIN dan perangkat terdaftar.

Tes: `supabase/tests/student_cards.sql`, `tests/school-admin.test.ts`.

### Membatalkan migrasi 18

```sql
begin;
drop function if exists public.admin_issue_card(uuid, uuid, text), public.admin_revoke_card(uuid, uuid),
  public.admin_card_status(uuid);
commit;
```

## Masuk untuk guru dan staf

`/masuk?untuk=staf` (tautan **Portal sekolah**): email + kata sandi saja, tanpa Google, kartu, atau PIN. Halaman sekolah dan pemerintah yang dibuka tanpa sesi mengarah ke sini; akun yang salah peran tetap ke `/akses-ditolak`.

## Fitur SMP/SMA untuk akun dari sekolah (migrasi 08 dan 10)

`private.require_smp()` (migrasi 08) dan `private.require_sma()` (migrasi 10) kini juga menerima akun v2 dengan keanggotaan aktif, sekolah terverifikasi, dan persetujuan data, sesuai jenjangnya. Profil demo lama diabaikan bila akun sudah punya keanggotaan v2. Migrasi 08–10 **sudah diterapkan** ke proyek demo pada 16 Des 2026. `supabase/tests/v2_level_gates.sql`, `smp_learning.sql`, `study_circle.sql`, dan `sma_growth.sql` lulus pada database yang sudah diterapkan.

## Tes perebutan kode aktivasi (dua akun Google, satu kode)

`npm run test:race` menjalankan dua sesi database paralel ke proyek demo. Sesi A mengklaim kode dan menahan kunci baris; sesi B mencoba kode yang sama dan harus menunggu (gagal karena `lock_timeout`). Keduanya diakhiri `ROLLBACK`, jadi tidak ada data yang tersimpan. Hasil 16 Des 2026: **lulus**; tidak ada identitas uji yang tertinggal.

## Uji manual di perangkat sungguhan (belum dilakukan)

Gunakan kode dari `supabase/.demo-codes.local.txt` (jangan dibagikan). Setiap kode hanya bisa dipakai sekali.

**A. SMP dengan Google pribadi (bima031)**
1. Buka `/` di HP → **Masuk dengan Google** → pilih Gmail uji.
2. Masukkan kode aktivasi bima031 → konfirmasi. Harus masuk ke beranda SMP.
3. Keluar, lalu masuk lagi dengan Google yang sama: langsung masuk tanpa kode.
4. Di browser lain, masuk dengan Gmail berbeda dan kode yang sama: harus ditolak.

**B. SMA dengan Google sekolah (citra042)**
1. Ganti domain kebijakan SMA Fiktif Samudra ke domain Google Workspace uji Anda (Akun siswa → Kebijakan masuk), dan isi email sekolah Citra dengan akun Workspace tersebut.
2. Ulangi langkah A dengan akun Workspace. Gmail pribadi harus ditolak.

**C. SMP/SMA dengan nama pengguna (dewi050, eka061)**
1. **Aktifkan akun → SMP/SMA → Nama pengguna** → masukkan kode → buat kata sandi.
2. Keluar, masuk lagi dengan nama pengguna + kata sandi.

**D. SD di HP keluarga (alya017, lalu raka018 di HP yang sama)**
1. Di HP: **Aktifkan akun → SD → Buat PIN**, isi nama pengguna, kode, centang orang tua, buat PIN.
2. Keluar → masuk dengan nama pengguna + PIN: berhasil di HP ini.
3. Coba PIN yang sama di laptop lain: tidak masuk; muncul permintaan izin komputer kelas.
4. Ulangi untuk raka018 di HP yang sama: kedua anak bisa masuk di HP itu.

**E. Komputer kelas**
1. Di laptop yang belum terdaftar, masuk sebagai alya017 + PIN → layar angka pasangan.
2. Guru BK (dengan MFA) membuka **Akun siswa → Komputer kelas**, mencocokkan angka, **Setujui** 30 menit.
3. Siswa menekan **Mulai** → masuk. Setelah waktu habis atau guru menekan **Akhiri sekarang**, siswa otomatis keluar.

**F. Kartu QR (setelah migrasi 18 diterapkan)**
1. Guru BK membuat kartu untuk alya017 dan mencetaknya.
2. Di HP alya017: **Pindai kartu siswa** → arahkan kamera → ketik PIN → masuk.
3. Guru mencabut kartu: kartu tidak bisa dipakai lagi.

## Pendaftaran mandiri SMP dengan Google (migrasi 27, diterapkan ke demo 16 Des 2026)

Perubahan aturan produk 16 Des 2026 oleh pemilik proyek: siswa SMP boleh daftar sendiri dengan akun Google pribadi, tanpa kode aktivasi sekolah, dan **semua fitur SMP terbuka** (termasuk Safe Space dan Lingkar Belajar). Ini pengecualian sadar terhadap prinsip "hak hanya dari penugasan tepercaya": kelas (7–9) dan kota diisi sendiri, tidak diverifikasi sekolah.

- Alur: `/masuk?jenjang=smp` → Masuk dengan Google (formulir membawa `jenjang=smp`, disimpan di cookie transaksi OIDC yang ditandatangani) → identitas belum tertaut → langsung `/daftar/smp` (pilih kelas dan kota, tombol **Mulai**) → `svc_self_register_smp` → sesi siswa → `/connect`. Berikutnya cukup Masuk dengan Google. Dari halaman lain (atau SMA), identitas belum tertaut tetap ke `/aktivasi/google`, yang juga menautkan ke `/daftar/smp`. `jenjang` hanya memilih layar berikutnya, tidak memberi hak apa pun; galat Google kembali ke `/masuk?jenjang=…`.
- Persetujuan (16 Des 2026, permintaan pemilik proyek agar tidak merepotkan siswa): tidak ada lagi kotak centang. Teks di bawah tombol Mulai menyatakan bahwa menekan Mulai berarti setuju memakai akun Google sendiri dan tidak menulis data nyata; server tetap mewajibkan `setuju=on` dan mencatat persetujuan `mandiri-1`.
- Kata sandi tetap milik Google; SAVORA tidak membuat atau menyimpan kata sandi untuk akun ini.
- Database: akun aktif, keanggotaan SMP aktif di sekolah virtual "Pendaftaran Mandiri SMP <kota>" (`schools.self_signup = true`, terverifikasi, tanpa staf dan tanpa institusi), kelas "<kelas> MANDIRI" per tahun ajaran, persetujuan `student_data` dan `personal_google` versi `mandiri-1`, identitas Google tertaut, audit `smp_self_signup`. Satu identitas Google hanya untuk satu akun.
- Karena tidak ada institusi sekolah, laporan dari akun ini diarahkan ke peninjau independen. Rank memakai kelas dan kota yang diisi sendiri.
- Dibatasi 10 pendaftaran per alamat jaringan per jam. Email Google harus terverifikasi.
- Risiko yang diterima: umur dan status siswa tidak terbukti, sehingga orang dewasa bisa menyamar di Safe Space dan Lingkar Belajar. Moderasi manusia tetap wajib; tidak ada pesan langsung.
- Tes: `supabase/tests/smp_self_signup.sql` (lulus uji rollback di demo), `tests/google.test.ts`, `tests/e2e/daftar-smp.spec.ts`. Alur dengan Google sungguhan belum diuji otomatis.

## Pendaftaran hybrid (migrasi 32 dan 33, diterapkan ke demo 17 Des 2026)

Siswa bisa memakai SAVORA tanpa kode sekolah. Menghubungkan sekolah bersifat opsional dan bisa dilakukan nanti dari Profil.

- **SD** (`/daftar/sd`): orang tua masuk dengan Google miliknya (cookie `savora_wali`, 15 menit, bukan sesi siswa). Kemudian orang tua memilih kelas 1–6 dan daerah, anak membuat PIN, dan orang tua menyetujui. Nama pengguna dibuat otomatis (hewan + 4 angka). Perangkat ini didaftarkan. Satu akun orang tua bisa mendaftarkan paling banyak 5 anak. Akun Google yang sudah dipakai siswa ditolak sebagai orang tua.
- **Orang tua** (`/wali`): mendaftarkan perangkat baru atau membuat PIN baru untuk anak yang didaftarkannya sendiri. Orang tua tidak bisa melihat isi aplikasi anak.
- **SMP/SMA** (`/daftar/smp`, `/daftar/sma`): Google milik siswa, lalu kelas dan daerah.
- **Hubungkan sekolah** (`/hubungkan-sekolah`): pakai kode aktivasi pribadi atau QR dari guru. Guru membuat QR di portal "Akun siswa"; isinya `/hubungkan-sekolah#kode=…`. Sebelum menyambung, siswa melihat pratinjau sekolah dan menekan konfirmasi. Halaman ini juga bisa dilewati.
- **Akun mandiri** ditempatkan di sekolah tiruan "Pendaftaran Mandiri <kota>" (`self_signup`). Laporan dari akun ini diteruskan ke peninjau independen, jadi Lapor dan Bantuan tetap berjalan tanpa sekolah.
- **Setelah terhubung** (migrasi 33): siswa mendapat papan peringkat "Sekolah", halaman Sekolahku (program sekolah, tugas dari wali kelas, dan permintaan jadwal BK dengan pilihan tetap, tanpa teks bebas), serta peran staf baru `counselor` (Guru BK). Di portal ada tab "Program, tugas, BK". Semua fungsi staf memerlukan MFA.

Uji lokal: Vitest (`tests/hybrid.test.ts`, `tests/google.test.ts`) dan E2E (`tests/e2e/daftar-hybrid.spec.ts`). Uji coba migrasi dilakukan dengan rollback dan peran yang ditiru.

Belum diuji:
- Google sungguhan untuk orang tua dan siswa SMA.
- Pemindaian QR dengan kamera sungguhan.
- Alur portal untuk program, tugas, dan BK dengan staf ber-MFA di peramban.
