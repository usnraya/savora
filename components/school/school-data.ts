import 'server-only';
import { authedClient, call, guard } from '@/lib/protection/rpc';

export type SchoolCase = {
  case_id: string;
  case_reference: string;
  category: string;
  needs_immediate_help: boolean;
  contact_preference: string;
  status: string;
  risk_level: string;
  description: string;
  attached_story: string | null;
  created_at: string;
  updated_at: string;
};

// The database function returns only cases assigned to this user, in the user's school.
// No service role, student roster, school-wide count, or inference across institutions.
export async function schoolCases(): Promise<SchoolCase[] | null> {
  return guard(await call<SchoolCase[]>(await authedClient(false), 'school_cases'));
}

export type SchoolReferral = { case_id: string; referred_at: string; assigned: boolean };

// Which of this officer's cases were referred to the government and whether an officer picked them
// up. Null when the database cannot answer (then the list falls back to the case status alone).
export async function schoolReferrals(): Promise<Map<string, SchoolReferral> | null> {
  const result = await call<SchoolReferral[]>(await authedClient(false), 'school_case_referrals');
  return result.ok ? new Map(result.data.map((r) => [r.case_id, r])) : null;
}
