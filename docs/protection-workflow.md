# Alur perlindungan (data fiktif)

Dasar skemanya ada di migrasi `20261214000005_protection_workflow.sql`. Rujukan ke pemerintah dan riwayat koordinasi ditambahkan di migrasi berikutnya, sampai `20261218000037_case_coordination.sql`. Tes `supabase/tests/protection_workflow.sql` sudah dijalankan pada proyek demo dan lulus. Sejak 18 Desember 2026, antarmuka tidak lagi memakai rujukan ke pemerintah: portal sekolah tidak punya tombol rujuk, dan web pemerintah hanya menampilkan urutan sekolah untuk sosialisasi (`gov_school_case_ranking`, migrasi 40). Fungsi rujukan lama masih ada di database tetapi tidak dipanggil antarmuka. Alur dari sisi pengguna diuji dengan Playwright (`tests/e2e/protect.spec.ts`, `school-actions.spec.ts`). Semua data di dalamnya fiktif.

## Prinsip
- Semua akses klien melalui fungsi `SECURITY DEFINER` dengan `set search_path = ''`, memeriksa `auth.uid()` dan peran tepercaya (`private.memberships`, `private.government_memberships`, `private.government_roles`, afiliasi, clearance). Metadata JWT tidak dipakai.
- Tabel baru: RLS aktif, tanpa kebijakan, tanpa hak klien. Kebijakan lama `story_read`/`story_submit` dihapus; hak tabel `public.stories` tetap dicabut.
- `EXECUTE` dicabut dari `public`/`anon`; hanya `authenticated` yang diberi, dan tiap fungsi menegakkan perannya sendiri. Fungsi lama (`submit_report(text,text)`, `my_assigned_cases`, `update_case`, `moderate_story(uuid,text)`, dst.) tetap tanpa hak.
- Isolasi demo: `private.application_settings.demo_mode` harus `'true'` (default `'false'`, gagal-tertutup) **dan** pemanggil ada di `private.demo_accounts` dengan `is_demo`. Jika tidak, `Demo mode required`.
- Audit: `private.audit_log` hanya-tambah (trigger menolak UPDATE/DELETE/TRUNCATE; hak dicabut). Hanya kode dan id yang dicatat, tanpa isi cerita/laporan/catatan. `private.case_status_history` juga hanya-tambah.

## Fungsi (public, authenticated)
| Area | Fungsi | Peran |
|---|---|---|
| Safe Space | `submit_story`, `resubmit_story`, `my_stories`, `list_published_stories`, `add_story_support`, `submit_response`, `list_published_responses` | siswa usia >=13 dan kelas 7-12 (`private.can_socialize()`) |
| Moderasi | `moderation_queue`, `moderate_story`, `add_story_internal_note`, `moderate_response` | `moderator` |
| Laporan | `submit_report` (7 argumen), `my_reports`, `my_case_timeline` | siswa mana pun |
| Penerimaan | `intake_queue`, `intake_review` | `intake` |
| Risiko/catatan | `set_case_risk`, `add_case_internal_note` | petugas kasus yang berwenang (sekolah/independen/pemerintah yang ditugaskan, atau `intake`) |
| Sekolah | `school_cases`, `school_update_case`, `refer_case` | `school` + afiliasi institusi kasus + ditugaskan |
| Independen | `independent_cases`, `independent_update_case` | `independent` + clearance + bebas konflik |
| Pemerintah | `gov_referrals`, `gov_unassigned_referrals`, `government_assign_officer`, `gov_update_case`, `gov_request_info`, `gov_aggregate_stats` | anggota pemerintah; penugasan dan daftar triase hanya supervisor |

Fungsi operator: `private.assign_case(case_id, officer)` — tidak dapat dieksekusi `public`/`anon`/`authenticated`; hanya pemilik (`postgres`) dan `service_role` jika ada.

## Perilaku utama
- **Cerita**: kategori `pertemanan, bullying, cyberbullying, kehidupan_sekolah, tekanan_akademik, dukungan, cerita_positif`. Status `draft, pending_review, needs_revision, approved, published, rejected, archived` (status lama `pending` tetap valid tetapi tidak pernah terbit). Alias acak dibuat server per cerita dan disimpan di `private.story_aliases`; daftar terbit hanya `id, alias, category, body, published_at`. Penjelasan revisi (`stories.revision_message`, terlihat penulis) terpisah dari catatan internal moderator (`private.story_moderation_notes`). Dukungan hanya tiga kunci tetap, tanpa hitungan yang dikembalikan. Tanggapan: `pending_review` lalu `moderate_response`. Moderator tidak dapat membaca laporan, kasus, atau profil.
- **Laporan**: kategori `bullying_verbal, bullying_fisik, cyberbullying, pengucilan_sosial, intimidasi, merasa_tidak_aman, lainnya`; bukti tidak diperlukan; preferensi kontak `aplikasi_saja | jangan_hubungi_dulu | wali_terpercaya` (nilai ini rancangan awal, bukan standar). Referensi `ASG-DEMO-000001` dari sequence. Rute awal: `independent` bila `involves_school_staff` atau afiliasi institusi pelapor bukan tepat satu; selain itu `school`. Cerita hanya ditransfer bila `p_story_id` milik sendiri **dan** `p_confirm_story_transfer = true`; yang disalin adalah cuplikan isi, tanpa alias/id penulis.
- **Siklus kasus**: `submitted, received, under_assessment, action_required, referred, in_progress, follow_up, closed, reopened`, tabel transisi `private.case_transitions`. `submitted -> received` hanya oleh `intake`. Penutupan dan pembukaan kembali wajib alasan (>=5 karakter). Risiko (`pending_assessment, low, medium, high, critical`) hanya diubah petugas manusia lewat `set_case_risk`; tidak pernah otomatis. Siswa hanya melihat referensi, status, dan pembaruan yang sengaja dibuat terlihat (`private.case_student_updates`); catatan internal, risiko, dan identitas aktor tidak dikembalikan.
- **Rute independen**: tidak pernah terlihat peran sekolah. Petugas harus berperan `independent`, punya clearance per kasus, dan lolos `private.officer_conflict` (bukan pelapor, tanpa afiliasi ke institusi kasus atau institusi pelapor, tanpa peran `school`). Dievaluasi ulang setiap panggilan.
- **Pemerintah**: hanya rujukan dengan `assigned_officer` = pemanggil. `gov_aggregate_stats()` menekan kelompok < 5 menjadi `NULL`, tanpa id kasus.

## Prosedur operator tepercaya (bukan klien)
Dilakukan dengan SQL berhak istimewa (`postgres`/`service_role`), bukan melalui API klien:
1. Atur `update private.application_settings set value = 'true' where key = 'demo_mode'` hanya pada proyek demo terpisah.
2. Provisi pengguna: baris `private.memberships` (`student|moderator|school|independent|intake`), `private.student_profiles`, `private.government_memberships` (+ `private.government_roles.is_supervisor`), `private.demo_accounts`, `private.institutions`, `private.institution_affiliations`.
3. Kasus baru berstatus `submitted`. Petugas `intake` meninjau dan menetapkan rute lewat `intake_review` (rute sekolah ditolak jika melibatkan staf sekolah atau institusi tak diketahui; perubahan rute mengosongkan penugasan).
4. Penugasan: `select private.assign_case('<case_id>', '<officer_id>')`. Menolak status `submitted`, pelapor sendiri, petugas sekolah tanpa afiliasi institusi kasus, dan petugas independen yang konflik; untuk rute independen fungsi ini juga membuat baris `private.independent_clearances`.
5. Pencabutan: hapus keanggotaan/afiliasi/clearance atau kosongkan `cases.assigned_to`; berlaku pada panggilan berikutnya. Proses pencabutan dan penilaian clearance yang diaudit belum dirancang.
6. Penugasan petugas pemerintah ke rujukan dilakukan supervisor lewat `government_assign_officer` (petugas harus anggota pemerintah, akun demo, bebas konflik).

## Temuan `docs/security-review.md`
- #1 (demo terisolasi): dimitigasi pada tingkat fungsi oleh `demo_mode` + `demo_accounts`; protokol safeguarding nyata tetap tidak ada.
- #2: institusi kasus ditetapkan server saat `submit_report` dari satu afiliasi pelapor; constraint `assigned_case_has_institution` diganti `..._v2` (NOT VALID, mengizinkan kasus independen tanpa institusi). Constraint `NOT VALID` lama tidak divalidasi; inventarisasi data tetap diperlukan.
- #3: konflik independen kini juga dicek saat penugasan (`assign_case`), bukan hanya saat akses. Penilaian/pencabutan clearance masih manual.
- #4: akses siswa ke perkembangan memerlukan peran siswa + demo pada setiap panggilan, sehingga pencabutan peran langsung menutup akses. Kebijakan retensi belum ditetapkan.

## BELUM DIVERIFIKASI / keterbatasan
- Seluruh migrasi dan tes belum dijalankan; sintaks, urutan objek, dan pesan error di tes hanya ditinjau secara statis. Tidak ada `lint`, `typecheck`, `build`, atau tes e2e yang dijalankan (tidak ada kode aplikasi diubah, UI belum terhubung).
- Dugaan yang perlu diuji: nama constraint (migrasi menghapus semua CHECK pada `private.memberships` dan CHECK berisi `state` pada `public.stories`), update `reports.route` + `cases.route` dalam satu pernyataan terhadap FK `(report_id, route)`, hasil `format('%I ...')` pada blok grant, pesan `permission denied` persis pada tes, dan keberadaan peran `service_role`.
- Tes tidak menguji: konkurensi, `NOT VALID` pada data lama, ketiadaan hak pada seluruh tabel selain sampel, `service_role` sebagai pemanggil, atau konfigurasi API/PostgREST (mis. ekspos skema `private`).
- Alias acak memakai `random()` (bukan kriptografis; tabrakan alias mungkin). Isi bebas cerita dan laporan dapat mengungkap identitas; moderasi tidak menjamin anonimitas.
- Tabel lama `public.case_history` dan kolom `cases.status` tidak digunakan alur baru; `reports.route` dan `cases.route` dipertahankan.
- Tidak ada notifikasi, pesan langsung, penghargaan laporan, atau klaim bantuan nyata. Aturan usia/kelas adalah aturan prototipe, bukan verifikasi usia atau nasihat hukum. Tinjauan keselamatan manusia dan hukum belum dilakukan; `docs/safety-release-checklist.md` tetap belum terpenuhi.
