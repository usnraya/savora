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
