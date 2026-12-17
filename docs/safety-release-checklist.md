# Gerbang aktivasi fitur sensitif

Status: **belum boleh diaktifkan**. Daftar ini adalah persyaratan, bukan bukti penerapan atau tinjauan hukum.

## Lingkungan dan data
- [ ] Pisahkan proyek demo dan produksi, akun, penyimpanan, kunci, serta kebijakan akses.
- [ ] Pastikan demo hanya menggunakan konten fiktif; jelaskan bahwa tidak ada respons nyata.
- [ ] Tetapkan retensi, penghapusan, pencadangan, dan prosedur insiden; jangan gunakan data siswa nyata pada demo.

## Kewenangan dan alur kasus
- [ ] Tentukan sumber identitas dan afiliasi institusi yang tepercaya; uji penolakan lintas institusi menggunakan sesi berbeda.
- [ ] Pastikan rujukan independen memiliki peninjauan konflik kepentingan, petugas berwenang, dan pencabutan akses; uji perubahan penugasan dan afiliasi.
- [ ] Pisahkan catatan internal dari pembaruan pelajar; tetapkan akses setelah perubahan atau pencabutan peran.
- [ ] Verifikasi seluruh migrasi, constraint, fungsi, kebijakan RLS dan storage pada Supabase lokal yang terisolasi; uji dengan identitas terpisah tanpa service role.
- [ ] Tinjau akses bersamaan, audit log, distribusi notifikasi, dan link file privat.

## Safeguarding dan moderasi
- [ ] Tetapkan kebijakan moderasi manusia, prosedur eskalasi dan jam layanan nyata sebelum menerima konten pengguna.
- [ ] Tetapkan jalur aman bagi konflik dengan sekolah dan bahaya langsung; pastikan tidak ada janji anonimitas absolut.
- [ ] Selesaikan penilaian risiko usia, aksesibilitas, keamanan independen, tinjauan hukum dan persetujuan institusi terkait.

Tidak ada butir di atas yang dianggap selesai hanya karena skema SQL atau tampilan tersedia. Pencabutan akses di migrasi tidak boleh dibalik sampai implementasi dan pengujian dinilai memadai.
