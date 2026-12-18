import { StudentFlash, StudentTitle } from '@/components/student-app/student-ui';
import { DuelScreen, type DuelState } from '@/components/student-app/duel-screen';
import { authedClient, call } from '@/lib/protection/rpc';

export const dynamic = 'force-dynamic';

export default async function Tanding({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const { pesan } = await searchParams;
  const state = await call<DuelState>(await authedClient(false), 'duel_state');
  return (
    <>
      <StudentTitle title="Tanding cerdas cermat" back="/sma/app/progres" subtitle="Tantang pemain kelasmu. Menang menambah poin rank." />
      <StudentFlash code={pesan} />
      <DuelScreen state={state.ok ? state.data : null} rankHref="/sma/app/progres" />
    </>
  );
}
