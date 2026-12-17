'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { deviceLabel, ensureDeviceHash } from '@/lib/auth/device';
import { clearGuardian, readGuardian } from '@/lib/auth/guardian';
import { withinLimit } from '@/lib/auth/limits';
import { hashPin, pinProblem } from '@/lib/auth/pin';
import { createAdminClient } from '@/lib/supabase/admin';

const page = '/wali';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const go = (query: string): never => redirect(`${page}?${query}`);

async function guardianAndChild(form: FormData) {
  const guardian = await readGuardian();
  if (!guardian) redirect(page);
  const child = form.get('anak');
  if (typeof child !== 'string' || !uuid.test(child)) go('galat=gagal');
  const admin = createAdminClient();
  if (!admin) go('galat=gagal');
  if (!(await withinLimit('device', `wali:${guardian.subject}`))) go('galat=terlalu-sering');
  return { guardian, child: child as string, admin: admin! };
}

// This phone or laptop becomes the child's device (the guardian set the child up, so no school code).
export async function guardianDevice(form: FormData) {
  const { guardian, child, admin } = await guardianAndChild(form);
  const { data, error } = await admin.rpc('svc_guardian_register_device', {
    p_issuer: guardian.issuer, p_subject: guardian.subject, p_account: child,
    p_device_hash: await ensureDeviceHash(), p_label: deviceLabel((await headers()).get('user-agent')),
  });
  const result = (data ?? {}) as { ok?: boolean; reason?: string };
  if (error || !result.ok) go(`galat=${result.reason === 'device_in_use' ? 'device_in_use' : 'gagal'}`);
  go('info=perangkat');
}

export async function guardianPin(form: FormData) {
  const pin = form.get('pin');
  if (typeof pin !== 'string' || pinProblem(pin)) go('galat=pin-lemah');
  if (pin !== form.get('pin2')) go('galat=pin-beda');
  const { guardian, child, admin } = await guardianAndChild(form);
  const { data, error } = await admin.rpc('svc_guardian_reset_pin', {
    p_issuer: guardian.issuer, p_subject: guardian.subject, p_account: child, p_pin_hash: await hashPin(pin as string),
  });
  if (error || !(data as { ok?: boolean } | null)?.ok) go('galat=gagal');
  go('info=pin');
}

export async function guardianLeave() {
  await clearGuardian();
  redirect('/masuk?jenjang=sd');
}
