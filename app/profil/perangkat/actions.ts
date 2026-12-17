'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createSupabaseClient } from '@/lib/supabase/server';
import { pushCookie } from '@/lib/push/subscription';

export async function revokeDevice(form: FormData) {
  const id = form.get('id');
  const client = await createSupabaseClient();
  if (!client || typeof id !== 'string' || !/^[0-9a-f-]{36}$/.test(id)) redirect('/profil/perangkat?galat=1');
  // The database only revokes devices of the signed-in account.
  const { data, error } = await client.rpc('revoke_my_device', { p_device: id });
  revalidatePath('/profil/perangkat');
  redirect(error || data !== true ? '/profil/perangkat?galat=1' : '/profil/perangkat?info=dicabut');
}

export async function signOutEverywhere() {
  const client = await createSupabaseClient();
  // Every device of this account stops receiving notifications too.
  if (client) await client.rpc('delete_push_subscription', { p_all: true }).then(() => undefined, () => undefined);
  (await cookies()).set(pushCookie, '', { path: '/', maxAge: 0 });
  const result = client ? await client.auth.signOut({ scope: 'global' }) : null;
  redirect(!result || result.error ? '/profil/perangkat?galat=1' : '/masuk?keluar=1');
}
