import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { caseStatuses, formatDate, label, reportCategories, riskLevels, caseCode } from '@/lib/protection/labels';
import { schoolCases } from './school-data';
import styles from './school.module.css';
import { SchoolDemo } from './school-demo';
import { ReferralDirectory } from './referral-directory';

// No school-wide aggregate or roster is inferred here. Every row is already authorized by school_cases().
export async function SchoolSection({ section }: { section: string }) {
  if (section === 'tindak-lanjut' || section === 'rujukan') {
    const cases = await schoolCases();
    const active = (cases ?? []).filter((item) => item.status !== 'closed');
    const referred = (cases ?? []).filter((item) => item.status === 'referred');
    const isReferral = section === 'rujukan';
    const items = isReferral ? referred : active;
    return (
      <>
        <p className={styles.eyebrow}>{isReferral ? 'RUJUKAN' : 'TINDAK LANJUT'}</p>
        <h1 className={styles.title}>{isReferral ? 'Rujukan kasus' : 'Tindak lanjut kasus'}</h1>
        <p className={styles.intro}>{isReferral ? 'Kasus yang statusnya saat ini dirujuk. Rujukan dilakukan dari detail kasus oleh petugas yang ditugaskan.' : 'Kasus aktif yang ditugaskan kepadamu. Buka detail untuk memperbarui status, menilai risiko, atau menambah catatan internal.'}</p>
        <p className={styles.notice}>Simulasi / demo dengan data fiktif. {isReferral ? 'Daftar ini berdasarkan status kasus saat ini, bukan riwayat lengkap atau status penerimaan lembaga. Tidak ada lembaga nyata yang dihubungi.' : 'Identitas pelapor tidak ditampilkan. Catatan internal tidak terlihat oleh pelajar.'}</p>
        <section className={styles.panel} style={{ marginTop: 20 }} aria-labelledby="daftar"><div className={styles.panelHead}><h2 id="daftar">{isReferral ? 'Status: dirujuk' : 'Kasus aktif'}</h2><Link href="/sekolah/kasus" className={styles.panelLink}>Semua laporan <ArrowRight size={16} aria-hidden="true" /></Link></div>
          {cases === null ? <p className={styles.empty} role="alert">Kasus tidak dapat dimuat. Coba lagi nanti.</p> : items.length === 0 ? <p className={styles.empty}>Belum ada {isReferral ? 'kasus dengan status dirujuk' : 'kasus aktif'} yang ditugaskan.</p> : (
            <ul className={styles.list}>{items.map((item) => <li key={item.case_id}><strong>{caseCode(item.case_reference)}</strong> <span className={styles.badge}>{label(caseStatuses, item.status)}</span><small>{label(reportCategories, item.category)} · risiko {label(riskLevels, item.risk_level)} · {formatDate(item.updated_at)}</small><Link href={`/sekolah/kasus/${item.case_id}`} className={styles.panelLink}>Buka detail</Link></li>)}</ul>
          )}
        </section>
        {isReferral && <ReferralDirectory />}
      </>
    );
  }

  if (section === 'verifikasi' || section === 'pelajar' || section === 'edukasi' || section === 'analitik' || section === 'tim' || section === 'audit' || section === 'pengaturan') {
    return <SchoolDemo section={section} />;
  }

  const sections: Record<string, { title: string; text: string; detail: string; link?: string; linkText?: string }> = {
    verifikasi: { title: 'Verifikasi pelajar', text: 'Permintaan verifikasi akun pelajar akan dikelola di sini.', detail: 'Belum tersedia: pendaftaran, kode sekolah, dan persetujuan atau penolakan akun. Akun demo saat ini dibuat oleh operator tepercaya; halaman ini tidak memberi hak akses.' },
    pelajar: { title: 'Data pelajar', text: 'Daftar pelajar terverifikasi dan status akun akan tersedia di sini.', detail: 'Belum tersedia: daftar pelajar, pencarian, ekspor, dan status keaktifan. Tidak ada data atau nama pelajar yang ditampilkan sebagai contoh nyata.' },
    edukasi: { title: 'Program edukasi', text: 'Program pencegahan dan edukasi sekolah akan dikelola di sini.', detail: 'Belum tersedia: membuat program, menjadwalkan kegiatan, atau menghitung peserta. Materi publik yang sudah ada bisa dicoba tanpa membuat program.', link: '/sd', linkText: 'Lihat latihan publik SD' },
    analitik: { title: 'Analitik sekolah', text: 'Ringkasan agregat untuk evaluasi program akan tersedia di sini.', detail: 'Belum tersedia: grafik tren dan statistik seluruh sekolah. Ringkasan beranda hanya menghitung kasus yang ditugaskan kepada akun ini; jangan memakainya sebagai statistik sekolah.', link: '/sekolah/dashboard', linkText: 'Kembali ke ringkasan pribadi' },
    tim: { title: 'Tim dan hak akses', text: 'Pengelolaan anggota dan hak akses sekolah akan tersedia di sini.', detail: 'Belum tersedia: mengundang anggota, mengubah peran, atau menonaktifkan akun. Hak akses tetap ditetapkan operator tepercaya di luar halaman ini.' },
    audit: { title: 'Audit aktivitas', text: 'Riwayat aktivitas yang berwenang akan tersedia di sini.', detail: 'Belum tersedia: melihat, mencari, atau mengunduh audit melalui aplikasi. Audit pada basis data tidak otomatis berarti halaman audit ini sudah berfungsi.' },
    pengaturan: { title: 'Pengaturan sekolah', text: 'Pengaturan profil sekolah dan preferensi akan tersedia di sini.', detail: 'Belum tersedia: nama, logo, alamat, atau preferensi sekolah. Prototipe ini tidak menampilkan identitas lembaga nyata.' },
  };
  const info = sections[section];
  if (!info) return null;
  return (
    <>
      <p className={styles.eyebrow}>SCHOOL PROTECTION CENTER</p>
      <h1 className={styles.title}>{info.title}</h1>
      <p className={styles.intro}>{info.text}</p>
      <section className={styles.panel} style={{ marginTop: 24 }} aria-labelledby="status"><div className={styles.panelHead}><h2 id="status">Status fitur</h2><span className={`${styles.badge} ${styles.badgeWarn}`}>Belum tersedia</span></div><p>{info.detail}</p>{info.link && <Link href={info.link} className={styles.panelLink}>{info.linkText} <ArrowRight size={16} aria-hidden="true" /></Link>}</section>
      <p className={styles.notice}>Ini adalah prototipe. Jangan masukkan informasi pribadi atau kasus nyata.</p>
    </>
  );
}

export const schoolSections = ['verifikasi', 'pelajar', 'tindak-lanjut', 'rujukan', 'edukasi', 'analitik', 'tim', 'audit', 'pengaturan'] as const;
