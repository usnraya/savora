import Link from 'next/link';
import { PencilLine } from 'lucide-react';
import { loadSmpProgress } from '@/lib/learning/smp-server';
import { smpLevelTitle } from '@/lib/learning/smp-content';
import { authedClient, call } from '@/lib/protection/rpc';
import { RankNameForm } from '@/components/student-app/rank-name-form';
import { AnimalAvatar } from '@/components/student-app/animal-avatar';
import { cookies } from 'next/headers';
import { AccountSettings } from '@/components/student-app/account-settings';
import { PushToggle } from '@/components/student-app/push-toggle';
import { SchoolLinkCard } from '@/components/student-app/school-link-card';
import { pushCookie } from '@/lib/push/subscription';
import type { RankName } from '@/lib/learning/rank-names';
import { StudentFlash, StudentTitle } from '@/components/student-app/student-ui';
import styles from '@/components/student-app/app.module.css';

export default async function Profile({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const { pesan } = await searchParams;
  const client = await authedClient(false);
  const [progress, name, ranked] = await Promise.all([loadSmpProgress(client), call<RankName>(client, 'my_rank_name'), call<{ me: { rank: number } | null; hidden: boolean }>(client, 'learning_rank', { p_scope: 'kota' })]);
  const me = name.ok ? name.data : null;
  return (
    <>
      <StudentTitle title="Profil" />
      <section className={styles.studentCard} aria-labelledby="nama">
        <div className={styles.profileHead}>
          <AnimalAvatar avatar={me?.avatar ?? 'rubah'} size={56} />
          <div>
            <h2 id="nama">{me?.pseudonym ?? 'Sahabat Savora'}</h2>
            <p>Siswa SMP</p>
            {progress && <p>Level {progress.level} · {smpLevelTitle(progress.level)} · {progress.total_xp} XP</p>}
          </div>
        </div>
        <div className={styles.studentActions}><Link href="/smp/app/progres" className={styles.studentButtonQuiet}>Lihat progres dan rank</Link></div>
      </section>
      <StudentFlash code={pesan} />
      <details id="nama-rank" className={styles.confirmRow} style={{ marginTop: 14 }} open={Boolean(pesan && pesan !== 'tersimpan')}>
        <summary className={styles.studentRow}>
          <span className={styles.studentRowIcon}><PencilLine size={22} aria-hidden="true" /></span>
          <span className={styles.studentRowBody}><strong>Ganti nama dan hewan</strong><small>Yang dilihat teman di papan peringkat</small></span>
        </summary>
        <RankNameForm name={me} rank={ranked.ok && !ranked.data.hidden ? ranked.data.me?.rank ?? null : null} back="/smp/app/profil" inline />
      </details>
      <SchoolLinkCard client={client} level="smp" />
      <PushToggle serverOn={Boolean((await cookies()).get(pushCookie)?.value)} />
      <AccountSettings />
    </>
  );
}
