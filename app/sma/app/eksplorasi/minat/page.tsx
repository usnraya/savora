import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { InterestStepper } from '@/components/student-app/interest-stepper';
import { StudentEmpty, StudentFlash, StudentTitle } from '@/components/student-app/student-ui';
import styles from '@/components/student-app/teen.module.css';
import { areas, fields } from '@/lib/growth/content';
import { topAreas } from '@/lib/growth/interest';
import { authedClient, call, guard } from '@/lib/protection/rpc';
import { formatDate } from '@/lib/protection/labels';

export const dynamic = 'force-dynamic';
type Profile = { scores: number[]; updated_at: string };

// Each area has three statements answered 1-4, so a score is between 3 and 12.
const percent = (score: number) => Math.round(((Math.min(12, Math.max(3, score)) - 3) / 9) * 100);

export default async function Interests({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const { pesan } = await searchParams;
  const result = await call<Profile[]>(await authedClient(false), 'my_interest_profile');
  const profile = guard(result)?.[0] ?? null;
  const top = profile ? topAreas(profile.scores) : [];
  const matching = top.length ? fields.filter((field) => field.areas.some((key) => top.some((area) => area.key === key))) : [];
  return (
    <>
      <StudentTitle title="Minat dan kekuatan" back="/sma/app/eksplorasi" subtitle="Refleksi diri, bukan tes psikologi. Hasilnya bisa berubah." />
      <StudentFlash code={pesan} />
      {profile && (
        <section className={styles.card} aria-labelledby="hasil">
          <h2 id="hasil">Kecenderunganmu saat ini</h2>
          <p className={styles.sub}>Diperbarui {formatDate(profile.updated_at)}</p>
          <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
            {top.map((area) => <div key={area.key} className={styles.top}><strong>{area.name}</strong><p>{area.text}</p></div>)}
          </div>
          <ul className={styles.areas} aria-label="Skor per area">
            {areas.map((area, index) => (
              <li key={area.key}>
                <span><span>{area.name}</span><span>{profile.scores[index]}/12</span></span>
                <span className={styles.areaBar} aria-hidden="true"><span style={{ width: `${percent(profile.scores[index])}%` }} /></span>
              </li>
            ))}
          </ul>
          {matching.length > 0 && (
            <div className={styles.spot} style={{ boxShadow: 'none' }}>
              <div><small>Bidang yang bisa kamu jelajahi</small><strong>{matching.map((f) => f.name).join(', ')}</strong></div>
              <Link href="/sma/app/eksplorasi/jelajah" className={styles.go}>Jelajahi <ArrowRight size={16} aria-hidden="true" /></Link>
            </div>
          )}
        </section>
      )}
      {!profile && !result.ok && <StudentEmpty>Hasil sebelumnya belum dapat dimuat. Kamu tetap bisa mengisi refleksi.</StudentEmpty>}
      <InterestStepper again={profile !== null} />
    </>
  );
}
