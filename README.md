# A Safer Generation

Prototipe pendidikan dan keselamatan anak berbahasa Indonesia. **Belum siap untuk penggunaan nyata atau deployment publik.** Jangan masukkan data pribadi, cerita, atau laporan nyata. Ini bukan layanan darurat dan tidak menjanjikan bantuan atau dukungan institusi nyata.

## Yang tersedia dan batasnya

- Halaman publik `/sd` menyediakan empat latihan kelas 6: keamanan digital, matematika, Bahasa Indonesia, dan anti-perundungan. Jawaban dan hasil hilang saat dimuat ulang, tanpa database atau XP. Panduan bantuan tersedia di `/bantuan` dan `/sd/bantuan`.
- `/login` menyediakan masuk dengan email dan kata sandi Supabase; `/akun` memeriksa pengguna di server dan menyediakan keluar. Penyegaran sesi menggunakan cookie. Implementasi ini diuji dengan mock, **belum diverifikasi terhadap Supabase nyata**. Tidak ada pendaftaran atau akun demo bawaan.
- Otorisasi peran, penyimpanan aplikasi, cerita dan moderasi, laporan, penanganan kasus, dashboard institusi, dan XP belum terintegrasi sebagai alur aplikasi. Fungsi database sensitif dikunci; migrasi dan RLS belum diverifikasi. PRD adalah sasaran, bukan daftar fitur aktif. Lihat [tinjauan keamanan](docs/security-review.md).

## Menjalankan secara lokal

Prasyarat: Node.js 20.9.0 atau lebih baru dan npm; versi Next.js dalam lockfile mensyaratkan Node tersebut. Dari direktori proyek:

```sh
npm ci
npm run dev
```

Buka http://localhost:3000. Halaman publik dan latihan tidak memerlukan konfigurasi Supabase. Untuk mencoba autentikasi dengan akun fiktif pada proyek nonproduksi terisolasi, ikuti [konfigurasi lokal](docs/deployment.md). Jangan simpan rahasia di repositori atau gunakan database produksi.

## Pemeriksaan

```sh
npm run lint
npm run typecheck
npm run test
npx playwright install chromium
npm run test:e2e
npm run build
```

E2E memulai server development sendiri pada port 3000; kosongkan port tersebut terlebih dahulu. Unit auth menggunakan mock, bukan Supabase nyata. Tes SQL/RLS belum dijalankan; tes SQL lama tidak sesuai lockdown. Perintah di atas bukan bukti kesiapan produksi. Hasil dan cakupan terakhir yang dicatat ada di [pengujian](docs/testing.md); status pekerjaan ada di [TASKS.md](TASKS.md).

Lihat juga [panduan demo](docs/demo-guide.md) dan [konfigurasi serta batas deployment](docs/deployment.md).
