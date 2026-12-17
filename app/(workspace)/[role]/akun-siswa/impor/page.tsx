import { notFound } from 'next/navigation';
import { ImportPanel } from '@/components/school/import-panel';
import { AccountsHeader, AdminOnly, MfaRequired, NotAdmin } from '@/components/school/student-accounts';
import styles from '@/components/school/school.module.css';
import { pickSchool } from '@/lib/school/admin';

export const dynamic = 'force-dynamic';

export default async function ImportPage({ params, searchParams }: { params: Promise<{ role: string }>; searchParams: Promise<{ sekolah?: string }> }) {
  if ((await params).role !== 'sekolah') notFound();
  const { schools, school } = await pickSchool((await searchParams).sekolah);
  if (!school) return <NotAdmin />;
  if (!school.mfa) return <MfaRequired back={`/sekolah/akun-siswa/impor?sekolah=${school.id}`} />;
  if (school.role !== 'school_admin') return <><AccountsHeader current="/sekolah/akun-siswa/impor" schools={schools} school={school} /><AdminOnly /></>;
  return (
    <>
      <AccountsHeader current="/sekolah/akun-siswa/impor" schools={schools} school={school} />
      <section className={styles.panel} style={{ marginTop: 20 }} aria-labelledby="impor">
        <h2 id="impor">Impor siswa dari CSV</h2>
        <p>Pratinjau dulu: SAVORA menghitung siswa baru, pembaruan, baris tanpa perubahan, dan baris gagal beserta saran perbaikan. Data baru disimpan setelah kamu konfirmasi. Sekolah tujuan selalu diambil dari akun admin, bukan dari isi berkas.</p>
        <ImportPanel school={school.id} />
      </section>
      <p className={styles.notice}>Gunakan data fiktif. Kode siswa dibaca sebagai teks agar angka nol di depan tidak hilang. Dua siswa dengan nama sama tidak pernah digabung; yang menentukan adalah kode siswa.</p>
    </>
  );
}
