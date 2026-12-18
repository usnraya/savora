import 'server-only';

import { cache } from 'react';
import { authedClient, call, guard } from '@/lib/protection/rpc';
import { caseCode } from '@/lib/protection/labels';
import type { GovNotice } from './protect-bell';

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

const riskRank: Record<string, number> = { critical: 3, high: 2, medium: 1, low: 0, pending_assessment: 0 };

// Open referrals needing help now come first, then risk set by staff, then the longest-waiting one.
export function byPriority<T extends { status: string; needs_immediate_help: boolean; risk_level: string; referred_at: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) =>
    Number(b.status !== 'closed') - Number(a.status !== 'closed') ||
    Number(b.needs_immediate_help) - Number(a.needs_immediate_help) ||
    (riskRank[b.risk_level] ?? 0) - (riskRank[a.risk_level] ?? 0) ||
    Date.parse(a.referred_at) - Date.parse(b.referred_at));
}

// New from a school (not yet picked up) or flagged as needing help now, and still open.
export const needsAttention = (r: GovReferral) => r.status !== 'closed' && (r.status === 'referred' || r.needs_immediate_help);

// One read per request for the shell, the page and its header. The database returns only referrals
// assigned to this officer; the triage list only answers supervisors (others get an access error).
export const govData = cache(async () => {
  const supabase = await authedClient(false);
  const [mineResult, triageResult] = await Promise.all([
    call<GovReferral[]>(supabase, 'gov_referrals'),
    call<GovTriage[]>(supabase, 'gov_unassigned_referrals'),
  ]);
  return {
    mine: guard(mineResult),
    mineError: mineResult.ok ? null : mineResult.reason,
    triage: triageResult.ok ? triageResult.data : null,
  };
});

type Registration = { status: string };

// The bell: referrals needing this officer, referrals waiting for triage (supervisors), and school
// registrations waiting for a platform verifier. Each source answers only for this account.
export const govNotices = cache(async () => {
  const { mine, triage } = await govData();
  const supabase = await authedClient(false);
  const verifier = await call<boolean>(supabase, 'am_i_verifier');
  const notices: GovNotice[] = [];
  for (const r of byPriority((mine ?? []).filter(needsAttention)).slice(0, 6)) {
    notices.push(r.needs_immediate_help
      ? { key: `r:${r.referral_id}`, tone: 'urgent', title: 'Butuh bantuan segera', text: `${caseCode(r.case_reference)} · ditandai pelapor`, href: `/pemerintah/kasus/${r.referral_id}` }
      : { key: `r:${r.referral_id}`, tone: 'new', title: 'Rujukan baru dari sekolah', text: `${caseCode(r.case_reference)} · belum mulai ditangani`, href: `/pemerintah/kasus/${r.referral_id}` });
  }
  if (triage && triage.length > 0) {
    notices.push({ key: 'triage', tone: 'triage', title: `${triage.length} rujukan menunggu penugasan`, text: 'Tugaskan petugas di Triase.', href: '/pemerintah/triase' });
  }
  if (verifier.ok && verifier.data === true) {
    const list = await call<{ ok?: boolean; reason?: string; registrations?: Registration[] }>(supabase, 'verifier_registrations');
    const data = list.ok ? list.data : null;
    const pending = data?.ok ? (data.registrations ?? []).filter((r) => r.status === 'pending').length : null;
    if (pending) notices.push({ key: 'school', tone: 'school', title: `${pending} sekolah menunggu verifikasi`, text: 'Periksa pendaftaran sekolah baru.', href: '/verifikasi-sekolah' });
    else if (data?.reason === 'mfa_required') notices.push({ key: 'school', tone: 'school', title: 'Cek pendaftaran sekolah', text: 'Masuk dengan kode dua langkah untuk melihat pendaftaran.', href: '/verifikasi-sekolah' });
  }
  return notices;
});
