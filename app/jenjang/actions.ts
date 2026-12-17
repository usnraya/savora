'use server';

import { redirect } from 'next/navigation';
import { isLevel } from '@/lib/auth/levels';
import { studentHomes } from '@/lib/auth/destination';
import { createSupabaseClient } from '@/lib/supabase/server';

const reasons = new Set(['school_managed', 'invalid_grade', 'terlalu-sering']);

// Change level and grade without signing in again. The database decides: only self sign-up accounts
// may change, the grade must fit the level, and every feature follows the new level from the next request.
export async function switchLevel(formData: FormData) {
  const level = formData.get('jenjang');
  const grade = Number(formData.get('grade'));
  if (!isLevel(level) || !Number.isInteger(grade)) redirect('/jenjang?galat=invalid_grade');
  const client = await createSupabaseClient();
  const user = client ? (await client.auth.getUser()).data.user : null;
  if (!client || !user) redirect('/app');
  const { data, error } = await client.rpc('switch_my_level', { p_level: level, p_grade: grade });
  const result = (data ?? {}) as { ok?: boolean; reason?: string };
  if (error || !result.ok) {
    const reason = !error && result.reason && reasons.has(result.reason) ? result.reason : 'gagal';
    redirect(`/jenjang?ke=${level}&galat=${reason}`);
  }
  redirect(studentHomes[`student_${level}`]);
}
