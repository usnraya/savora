import { cache } from 'react';
import 'server-only';

import { createSupabaseClient } from '../supabase/server';

export type StaffRole = 'school_admin' | 'recovery_officer' | 'homeroom' | 'counselor';
export type AdminSchool = { id: string; name: string; role?: StaffRole; mfa?: boolean };
export type StudentRow = {
  account_id: string; local_code: string; nickname: string; username: string | null; status: string;
  school_email: string | null; level: 'sd' | 'smp' | 'sma' | null; class: string | null; academic_year: string | null;
  membership: 'active' | 'ended' | 'none'; consent: boolean; methods: string[]; open_codes: Record<string, string>;
};
export type Policy = { allow_personal_google: boolean; allow_institution_google: boolean; institution_domains: string[]; allow_username: boolean; effective_from: string };
export type SchoolClass = { id: string; name: string; level: 'sd' | 'smp' | 'sma'; academic_year: string };
export type Overview = { role: StaffRole; school: AdminSchool; classes: SchoolClass[]; students: StudentRow[]; policies: { level: 'smp' | 'sma'; policy: Policy | null }[] };

// Schools where this account is staff (any role), with role and MFA state. The database decides; nothing here grants access.
export async function adminSchools(): Promise<AdminSchool[]> {
  const client = await createSupabaseClient(false);
  if (!client) return [];
  const { data, error } = await client.rpc('admin_my_schools');
  if (error || !Array.isArray(data)) return [];
  // Before migration 16 the database lists admins only and has no MFA requirement.
  return (data as AdminSchool[]).map((s) => ({ ...s, role: s.role ?? 'school_admin', mfa: s.mfa ?? true }));
}

export async function pickSchool(requested?: string) {
  const schools = await adminSchools();
  return { schools, school: schools.find((s) => s.id === requested) ?? schools[0] ?? null };
}

// Cached per request: the page and its header may both ask for the same school.
export const schoolOverview = cache(async (schoolId: string): Promise<Overview | null> => {
  const client = await createSupabaseClient(false);
  if (!client) return null;
  const { data, error } = await client.rpc('admin_school_overview', { p_school: schoolId });
  if (error || !data || (data as { ok?: boolean }).ok !== true) return null;
  return data as Overview;
});

// Accounts with an active QR card. Empty when the database predates migration 18 or refuses.
export async function cardHolders(schoolId: string): Promise<Set<string>> {
  const client = await createSupabaseClient(false);
  if (!client) return new Set();
  const { data, error } = await client.rpc('admin_card_status', { p_school: schoolId });
  const accounts = !error && data && (data as { ok?: boolean }).ok === true ? (data as { accounts?: unknown }).accounts : null;
  return new Set(Array.isArray(accounts) ? accounts.filter((a): a is string => typeof a === 'string') : []);
}
