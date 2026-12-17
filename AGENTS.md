# Panduan pengembangan ASG

## Arsitektur
Next.js App Router dan TypeScript strict. Komponen server menjadi pilihan awal; interaktivitas ditempatkan pada komponen klien sekecil mungkin. Data dan otorisasi sensitif berada di server dan PostgreSQL/Supabase dengan RLS.

## Alur kerja
Baca CLAUDE.md dan TASKS.md sebelum fase baru. Pertahankan fitur yang sudah bekerja. Gunakan npm secara konsisten. Perbarui dokumentasi dan status pengujian setelah setiap fase.

## Keamanan dan perlindungan anak
Jangan kumpulkan data sensitif nyata dalam prototipe. Jangan berikan hak institusi melalui pendaftaran mandiri atau metadata yang dikendalikan klien. Pisahkan identitas, konten komunitas, dan kasus. Cerita serta respons harus dimoderasi manusia sebelum terbit. Tidak ada pesan langsung antarpengguna. Tidak ada janji anonimitas absolut atau intervensi nyata dalam demo.

## Basis data
Migrasi dibuat berurutan, tanpa operasi destruktif pada data yang ada. Jangan gunakan basis data produksi untuk pengembangan. Aktifkan RLS deny-by-default, batasi fungsi istimewa, dan uji dengan identitas terpisah; service role bukan bukti RLS bekerja. Jangan simpan kunci rahasia dalam repositori.

## Kualitas
Validasi masukan pada batas kepercayaan. Gunakan HTML semantik, navigasi keyboard, fokus terlihat, kontras memadai, dan dukungan reduced motion. Jalankan lint, typecheck, tes relevan, dan build setiap fase. Catat tes yang belum dijalankan. Fitur hanya selesai jika implementasi dan pengujiannya benar-benar ada.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
