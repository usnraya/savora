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

const duelBack = z.enum(['/sd/app/tanding', '/smp/app/tanding', '/sma/app/tanding']);

// Joins the oldest open duel of the student's own level and grade, or opens one. The database picks
// opponent and questions; nothing about them is sent from here.
export async function startDuel(formData: FormData) {
  const back = duelBack.safeParse(formData.get('back'));
  if (!back.success) redirect('/akses-ditolak');
  const result = await call(await authedClient(true), 'duel_start');
  redirect(result.ok ? `${back.data}#soal` : `${back.data}?pesan=${result.reason}`);
}

// Only the chosen option indexes are sent; the database grades them and settles points.
export async function submitDuel(formData: FormData) {
  const answers: unknown[] = [];
  for (let i = 0; formData.has(`a${i}`); i++) answers.push(Number(formData.get(`a${i}`)));
  const parsed = z.object({ back: duelBack, duel: z.string().uuid(), answers: z.array(z.number().int().min(0).max(3)).min(1).max(10) })
    .safeParse({ back: formData.get('back'), duel: formData.get('duel'), answers });
  if (!parsed.success) {
    const back = duelBack.safeParse(formData.get('back'));
    redirect(back.success ? `${back.data}?pesan=tidak-valid#soal` : '/akses-ditolak');
  }
  const { back, duel } = parsed.data;
  const result = await call<string>(await authedClient(true), 'duel_submit', { p_duel: duel, p_answers: parsed.data.answers });
  redirect(`${back}?pesan=${result.ok ? `tanding-${result.data}` : result.reason}`);
}
