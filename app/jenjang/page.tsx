import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { LevelGradePicker } from '@/components/auth/level-grade-picker';
import { Onboard, onboardStyles as o } from '@/components/auth/onboard';
import { isLevel, levelNames, type Level } from '@/lib/auth/levels';
import { studentHomes } from '@/lib/auth/destination';
import { readSession } from '@/lib/auth/session';
import { createSupabaseClient } from '@/lib/supabase/server';
import { switchLevel } from './actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Jenjang dan kelas — SAVORA' };

const errors: Record<string, string> = {
  school_managed: 'Jenjang dan kelasmu diatur sekolah. Kalau ada yang kurang pas, ngobrol dengan wali kelasmu, ya.',
  invalid_grade: 'Kelasnya belum pas dengan jenjangnya. Coba pilih lagi, ya.',
  'terlalu-sering': 'Kamu sudah sering ganti jenjang. Istirahat dulu, coba lagi sekitar satu jam lagi.',
  gagal: 'Belum berhasil ganti jenjang. Coba lagi sebentar, ya.',
};

type Choice = { ok?: boolean; level?: Level; grade?: number; switchable?: boolean };

// Change level and grade while signed in: no second sign-in. The server re-checks everything.
export default async function LevelPage({ searchParams }: { searchParams: Promise<{ ke?: string; galat?: string }> }) {
  const client = await createSupabaseClient(false);
  const user = client ? (await client.auth.getUser()).data.user : null;
  if (!client || !user) redirect('/app');
  const { data } = await client.rpc('my_level_choice');
  const me = (data ?? {}) as Choice;
  // Older accounts (set up by a school before self sign-up) have no level choice: explain, do not bounce.
  if (!me.ok || !isLevel(me.level)) {
    const session = await readSession();
    const home = session.signedIn ? session.destination : '/app';
    return (
      <Onboard back={home} center>
        <h1 className={o.title}>Jenjang dan kelas</h1>
        <p className={o.notice} role="status">Jenjang dan kelasmu diatur sekolah. Kalau ada yang kurang pas, ngobrol dengan wali kelasmu, ya.</p>
        <div className={o.actions}><Link href={home} className={o.primary}>Kembali ke beranda</Link></div>
      </Onboard>
    );
  }
  const current = me.level;
  const home = studentHomes[`student_${current}`];
  const { ke, galat } = await searchParams;
  const message = galat ? errors[galat] ?? errors.gagal : null;
  const now = `${levelNames[current]}${me.grade ? `, kelas ${me.grade}` : ''}`;

  if (!me.switchable) {
    return (
      <Onboard back={home} center>
        <h1 className={o.title}>Jenjang dan kelas</h1>
        <p className={o.lede}>Sekarang kamu di {now}.</p>
        <p className={o.notice} role="status">Akunmu tersambung ke sekolah, jadi jenjang dan kelasmu diatur sekolah. Kalau ada yang kurang pas, ngobrol dengan wali kelasmu, ya.</p>
        <div className={o.actions}><Link href={home} className={o.primary}>Kembali ke beranda</Link></div>
      </Onboard>
    );
  }

  const initial = isLevel(ke) ? ke : current;
  return (
    <Onboard back={home}>
      <h1 className={o.title}>Sekarang kelas berapa?</h1>
      <p className={o.lede}>Sekarang kamu di {now}. Ganti kapan saja, progres dan lencanamu tetap aman.</p>
      {message && <p className={o.alert} role="alert">{message}</p>}
      <LevelGradePicker action={switchLevel} initialLevel={initial} initialGrade={initial === current && me.grade ? String(me.grade) : null}
        submit="Simpan" pending="Lagi menyiapkan…" />
    </Onboard>
  );
}
