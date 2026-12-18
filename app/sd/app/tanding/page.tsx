import { AppHeader, Flash } from '@/components/student-app/ui';
import { DuelScreen, type DuelState } from '@/components/student-app/duel-screen';
import { authedClient, call } from '@/lib/protection/rpc';

export const dynamic = 'force-dynamic';

export default async function Tanding({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const { pesan } = await searchParams;
  const state = await call<DuelState>(await authedClient(false), 'duel_state');
  return (
    <>
      <AppHeader title="Tanding cerdas cermat" back="/sd/app/prestasi?tab=rank" />
      <Flash code={pesan} />
      <DuelScreen state={state.ok ? state.data : null} rankHref="/sd/app/prestasi?tab=rank" />
    </>
  );
}
