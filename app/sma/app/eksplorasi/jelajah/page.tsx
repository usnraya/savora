import Link from 'next/link';
import { StudentTitle } from '@/components/student-app/student-ui';
import styles from '@/components/student-app/teen.module.css';
import { areas, fields } from '@/lib/growth/content';
import { topAreas } from '@/lib/growth/interest';
import { authedClient, call, guard } from '@/lib/protection/rpc';

export const dynamic = 'force-dynamic';

export default async function Browse() {
  const profile = guard(await call<{ scores: number[] }[]>(await authedClient(false), 'my_interest_profile'))?.[0] ?? null;
  const top = profile ? topAreas(profile.scores).map((area) => area.key as string) : [];
  const fits = (keys: readonly string[]) => keys.some((key) => top.includes(key));
  // Fields that match the student's top interests come first.
  const sorted = [...fields].sort((a, b) => Number(fits(b.areas)) - Number(fits(a.areas)));
  return (
    <>
      <StudentTitle title="Jelajah jurusan dan karier" back="/sma/app/eksplorasi" subtitle="Gambaran umum, bukan daftar kampus atau lowongan." />
      {!profile && <p className={styles.sub} style={{ marginTop: 12, fontSize: 13 }}>Isi <Link href="/sma/app/eksplorasi/minat" style={{ color: 'var(--accent)', fontWeight: 700 }}>Minat dan kekuatan</Link> dulu agar bidang yang cocok untukmu ditandai.</p>}
      <ul className={styles.list} style={{ marginTop: 14 }}>
        {sorted.map((field) => (
          <li key={field.key}>
            <details className={styles.field}>
              <summary><span>{field.name}{fits(field.areas) && <span className={styles.match}>Cocok dengan minatmu</span>}</span></summary>
              <dl>
                <div><dt>Yang dipelajari</dt><dd>{field.learn}</dd></div>
                <div><dt>Contoh profesi</dt><dd>{field.careers.join(', ')}</dd></div>
                <div><dt>Kemampuan yang berguna</dt><dd>{field.skills.join(', ')}</dd></div>
                <div><dt>Minat terkait</dt><dd>{field.areas.map((key) => areas.find((area) => area.key === key)?.name).join(' dan ')}</dd></div>
              </dl>
            </details>
          </li>
        ))}
      </ul>
      <p className={styles.sub} style={{ marginTop: 14 }}>Syarat masuk, nama program, dan peluang kerja berbeda-beda. Selalu cek sumber resmi kampus dan penyelenggara.</p>
    </>
  );
}
