import Link from 'next/link';
import { PencilLine } from 'lucide-react';
import { AnimalAvatar } from '@/components/student-app/animal-avatar';
import { RankNameForm } from '@/components/student-app/rank-name-form';
import type { RankName } from '@/lib/learning/rank-names';
import { cookies } from 'next/headers';
import { AccountSettings } from '@/components/student-app/account-settings';
import { PushToggle } from '@/components/student-app/push-toggle';
import { SchoolLinkCard } from '@/components/student-app/school-link-card';
import { pushCookie } from '@/lib/push/subscription';
import { StudentFlash, StudentTitle } from '@/components/student-app/student-ui';
import styles from '@/components/student-app/app.module.css';
import { smaLessons } from '@/lib/learning/sma-content';
import { loadSmaDone } from '@/lib/learning/sma-server';
import { authedClient, call, guard } from '@/lib/protection/rpc';

export const dynamic = 'force-dynamic';
type Summary = { goals_active: number; goals_done: number; reflections: number; has_profile: boolean };

export default async function Profile({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const { pesan } = await searchParams;
  const client = await authedClient(false);
  const [summaryResult, done, name] = await Promise.all([call<Summary[]>(client, 'growth_summary'), loadSmaDone(client), call<RankName>(client, 'my_rank_name')]);
  const me = name.ok ? name.data : null;
  const summary = guard(summaryResult)?.[0] ?? null;
  const stats = [
    { value: `${done.size}/${smaLessons.length}`, label: 'Materi selesai', href: '/sma/app/belajar' },
    { value: summary ? String(summary.goals_active) : '–', label: 'Tujuan aktif', href: '/sma/app/eksplorasi/rencana' },
    { value: summary ? String(summary.reflections) : '–', label: 'Catatan jurnal', href: '/sma/app/eksplorasi/refleksi' },
  ];
  return (
    <>
      <StudentTitle title="Profil" />
      <section className={styles.studentCard} aria-labelledby="nama">
        <div className={styles.profileHead}>
          <AnimalAvatar avatar={me?.avatar ?? 'rubah'} size={56} />
          <div><h2 id="nama">{me?.pseudonym ?? 'Sahabat Savora'}</h2><p>Siswa SMA · progresmu hanya terlihat olehmu</p></div>
        </div>
        <ul className={styles.profileStats}>
          {stats.map((s) => <li key={s.label}><Link href={s.href}><strong>{s.value}</strong><small>{s.label}</small></Link></li>)}
        </ul>
      </section>
      <StudentFlash code={pesan} />
      {me && (
        <details id="nama-rank" className={styles.confirmRow} style={{ marginTop: 14 }} open={Boolean(pesan && pesan !== 'tersimpan')}>
          <summary className={styles.studentRow}>
            <span className={styles.studentRowIcon}><PencilLine size={22} aria-hidden="true" /></span>
            <span className={styles.studentRowBody}><strong>Ganti nama samaran</strong><small>Nama aslimu tetap tidak ditampilkan</small></span>
          </summary>
          <RankNameForm name={me} rank={null} back="/sma/app/profil" inline ranked={false} />
        </details>
      )}
      <SchoolLinkCard client={client} level="sma" />
      <PushToggle serverOn={Boolean((await cookies()).get(pushCookie)?.value)} />
      <AccountSettings />
    </>
  );
}
