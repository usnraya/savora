'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { authedClient, call } from '@/lib/protection/rpc';
import { nameProblem, rankAnimals, tidyName } from '@/lib/learning/rank-names';

const back = z.enum(['/sd/app/prestasi?tab=rank', '/smp/app/progres', '/sma/app/progres']);

// Only a show/hide choice is sent. Who appears and in which order is decided by the database.
export async function setRankVisibility(formData: FormData) {
  const parsed = z.object({ visible: z.enum(['ya', 'tidak']), back }).safeParse({ visible: formData.get('visible'), back: formData.get('back') });
  if (!parsed.success) redirect('/akses-ditolak');
  const result = await call(await authedClient(true), 'set_rank_visibility', { p_visible: parsed.data.visible === 'ya' });
  const sep = parsed.data.back.includes('?') ? '&' : '?';
  redirect(`${parsed.data.back}${sep}pesan=${result.ok ? 'tersimpan' : result.reason}`);
}

const nameBack = z.enum(['/sd/app/profil', '/smp/app/profil', '/sma/app/profil']);

// The typed name is tidied and checked here, then checked again by the database (blocked words, uniqueness).
export async function setRankName(formData: FormData) {
  const name = tidyName(String(formData.get('name') ?? ''));
  const parsed = z.object({ animal: z.enum(rankAnimals), name: z.string().refine((v) => nameProblem(v) === null), back: nameBack })
    .safeParse({ animal: formData.get('animal'), name, back: formData.get('back') });
  if (!parsed.success) {
    const back = nameBack.safeParse(formData.get('back'));
    redirect(back.success ? `${back.data}?pesan=nama-format#nama-rank` : '/akses-ditolak');
  }
  const { animal, back } = parsed.data;
  const result = await call(await authedClient(true), 'set_rank_name', { p_animal: animal, p_name: parsed.data.name });
  redirect(`${back}?pesan=${result.ok ? 'tersimpan' : result.reason}#nama-rank`);
}
