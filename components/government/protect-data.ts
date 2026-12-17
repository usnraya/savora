import 'server-only';

import { authedClient, call, guard } from '@/lib/protection/rpc';

export type GovReferral = {
  referral_id: string;
  case_id: string;
  case_reference: string;
  category: string;
  needs_immediate_help: boolean;
  contact_preference: string;
  status: string;
  risk_level: string;
  description: string;
  reason: string;
  referred_at: string;
};
export type GovTriage = {
  referral_id: string;
  case_reference: string;
  category: string;
  needs_immediate_help: boolean;
  status: string;
  risk_level: string;
  referred_at: string;
};
export type GovStat = { dimension: 'status' | 'category'; bucket: string; total: number | null };

export async function protectData() {
  const supabase = await authedClient(false);
  const [mineResult, triageResult, statsResult] = await Promise.all([
    call<GovReferral[]>(supabase, 'gov_referrals'),
    call<GovTriage[]>(supabase, 'gov_unassigned_referrals'),
    call<GovStat[]>(supabase, 'gov_aggregate_stats'),
  ]);
  // A missing function permission is expected for ordinary officers; never widen scope to compensate.
  const mine = guard(mineResult);
  return {
    mine,
    mineError: mineResult.ok ? null : mineResult.reason,
    triage: triageResult.ok ? triageResult.data : null,
    isSupervisor: triageResult.ok,
    stats: statsResult.ok ? statsResult.data : null,
  };
}
