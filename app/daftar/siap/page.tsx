import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PartyPopper } from 'lucide-react';
import { Onboard, onboardStyles as o } from '@/components/auth/onboard';
import { levelNames, isLevel } from '@/lib/auth/levels';
import { createSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Akunmu siap — SAVORA' };

// Step 3 of sign-up: a short, warm "you are in". Linking a school is offered but can wait.
export default async function ReadyPage() {
  const client = await createSupabaseClient(false);
  const user = client ? (await client.auth.getUser()).data.user : null;
  if (!client || !user) redirect('/app');
  const { data } = await client.rpc('my_level_choice');
  const me = (data ?? {}) as { ok?: boolean; level?: unknown; grade?: number };
  const level = isLevel(me.level) ? me.level : null;
  return (
    <Onboard step={3} center>
      <div className={o.done} aria-hidden="true"><PartyPopper size={40} /></div>
      <h1 className={o.title}>Akunmu sudah siap!</h1>
      <p className={o.lede}>Senang kamu di sini. Pelan-pelan saja, kita belajar bareng.</p>
      {level && (
        <dl className={o.summary}>
          <div><dt>Jenjang</dt><dd>{levelNames[level]}</dd></div>
          {me.grade ? <div><dt>Kelas</dt><dd>{me.grade}</dd></div> : null}
        </dl>
      )}
      <p className={`${o.lede} ${o.gap}`}>Jenjang dan kelas bisa kamu ganti kapan saja dari aplikasi.</p>
      <div className={o.actions}>
        <Link href="/app" className={o.primary}>Mulai belajar</Link>
        <Link href="/hubungkan-sekolah?baru=1" className={o.secondary}>Hubungkan ke sekolah (boleh nanti)</Link>
      </div>
    </Onboard>
  );
}
