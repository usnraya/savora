# A Safer Generation

ASG adalah prototipe pendidikan dan perlindungan anak berbahasa Indonesia: pencegahan, perlindungan, dan intervensi, tanpa mengklaim dampak atau dukungan lembaga nyata.

## Teknologi dan lokasi
Next.js App Router, React, TypeScript strict, Tailwind CSS, Supabase PostgreSQL/Auth/Storage. Kode antarmuka di app/ dan components/; migrasi di supabase/migrations/; panduan di docs/. Gunakan server component secara default.

## Peran dan hak akses
Lima pengalaman: student_sd, student_smp, student_sma, school, government. Hak institusi hanya melalui penugasan tepercaya; pemilihan peran bukan otorisasi. Terapkan pemeriksaan server dan RLS. Jangan gunakan metadata klien sebagai sumber otorisasi.

## Desain dan keselamatan
Ikuti design.md. Gunakan bahasa Indonesia yang jelas, HTML semantik, fokus keyboard, kontras cukup, dan reduced motion. Demo hanya data fiktif; jangan terima data sensitif nyata. Cerita dan tanggapan memerlukan moderasi manusia. Jangan buat pesan langsung, tuduhan publik, penghargaan laporan, atau klaim bantuan nyata.

## Perintah
Gunakan npm: npm run dev, npm run lint, npm run typecheck, npm run test, npm run test:e2e, npm run build sesuai ketersediaan skrip. Catat kegagalan dan bagian yang belum diuji.

## Prioritas
Baca file ini sebelum setiap fase. Kerjakan alur perlindungan menyeluruh sebelum fitur sekunder. Jangan membuat klaim keberhasilan palsu, hardcode rahasia, menekan error TypeScript, atau menjalankan operasi database destruktif tanpa izin.
