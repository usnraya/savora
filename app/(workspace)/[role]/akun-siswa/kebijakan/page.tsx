import { notFound } from 'next/navigation';
import { AccountsHeader, AdminOnly, Flash, MfaRequired, NotAdmin } from '@/components/school/student-accounts';
import styles from '@/components/school/school.module.css';
import { pickSchool, schoolOverview } from '@/lib/school/admin';
import { setPolicy } from '../actions';

export const dynamic = 'force-dynamic';

export default async function PolicyPage({ params, searchParams }: { params: Promise<{ role: string }>; searchParams: Promise<{ sekolah?: string; info?: string; galat?: string }> }) {
  if ((await params).role !== 'sekolah') notFound();
  const query = await searchParams;
  const { schools, school } = await pickSchool(query.sekolah);
  if (!school) return <NotAdmin />;
  if (!school.mfa) return <MfaRequired back={`/sekolah/akun-siswa/kebijakan?sekolah=${school.id}`} />;
  if (school.role !== 'school_admin') return <><AccountsHeader current="/sekolah/akun-siswa/kebijakan" schools={schools} school={school} /><AdminOnly /></>;
  const overview = await schoolOverview(school.id);
  return (
    <>
      <AccountsHeader current="/sekolah/akun-siswa/kebijakan" schools={schools} school={school} />
      <Flash info={query.info} galat={query.galat} />
      <div className={styles.grid}>
        {(['smp', 'sma'] as const).map((level) => {
          const policy = overview?.policies.find((p) => p.level === level)?.policy ?? null;
          return (
            <section key={level} className={`${styles.panel} ${styles.span6}`} aria-labelledby={`kebijakan-${level}`}>
              <h2 id={`kebijakan-${level}`}>Cara masuk {level.toUpperCase()}</h2>
              <p>{policy ? 'Kebijakan aktif tersimpan. Perubahan dicatat sebagai versi baru.' : 'Belum ada kebijakan: hanya nama pengguna yang aktif dan Google nonaktif.'}</p>
              <form action={setPolicy} className={styles.formGrid}>
                <input type="hidden" name="sekolah" value={school.id} /><input type="hidden" name="jenjang" value={level} />
                <label className={styles.checkRow}><input type="checkbox" name="nama_pengguna" value="ya" defaultChecked={policy?.allow_username ?? true} /><span>Nama pengguna dan kata sandi</span></label>
                <label className={styles.checkRow}><input type="checkbox" name="pribadi" value="ya" defaultChecked={policy?.allow_personal_google ?? false} /><span>Google pribadi (Gmail). Tetap memerlukan izin Google pribadi yang dicatat per siswa.</span></label>
                <label className={styles.checkRow}><input type="checkbox" name="institusi" value="ya" defaultChecked={policy?.allow_institution_google ?? false} /><span>Google sekolah (Workspace). Email siswa harus sama dengan email sekolah di data impor.</span></label>
                <label className={styles.fieldLabel}>Domain Google sekolah
                  <input name="domain" className={styles.input} defaultValue={policy?.institution_domains.join(', ') ?? ''} placeholder="contoh: sekolah.sch.id" />
                </label>
                <button type="submit" className={styles.button}>Simpan kebijakan {level.toUpperCase()}</button>
              </form>
            </section>
          );
        })}
      </div>
      <p className={styles.notice}>SD selalu memakai nama pengguna atau kartu dengan PIN di perangkat terdaftar. Kebijakan dibaca dari sekolah pada undangan dan keanggotaan, bukan dari pilihan siswa. Domain email saja tidak memberi akses kelas.</p>
    </>
  );
}
