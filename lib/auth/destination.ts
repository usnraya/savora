// Decides which screen a signed-in user sees. Redirects only choose a view: every page and
// action re-checks permission on the server, so typing another home URL opens no data.
export type StudentState =
  | 'active' | 'legacy' | 'no_account' | 'suspended' | 'pending' | 'no_membership'
  | 'multiple' | 'school_unverified' | 'consent_pending';

export const studentHomes = { student_sd: '/play', student_smp: '/connect', student_sma: '/rise' } as const;
const staffHomes = { school: '/sekolah/dashboard', government: '/pemerintah/dashboard' } as const;

const knownStates: readonly string[] = ['active', 'legacy', 'no_account', 'suspended', 'pending',
  'no_membership', 'multiple', 'school_unverified', 'consent_pending'];

export function parseStudentState(value: unknown): StudentState {
  const state = value && typeof value === 'object' ? (value as { state?: unknown }).state : undefined;
  return typeof state === 'string' && knownStates.includes(state) ? (state as StudentState) : 'no_account';
}

export function destinationFor(roles: readonly string[], state: StudentState): string {
  // A blocked or ambiguous student state always wins over any role.
  if (['suspended', 'pending', 'no_membership', 'multiple', 'school_unverified', 'consent_pending'].includes(state)) {
    return '/status';
  }
  const student = roles.filter((role): role is keyof typeof studentHomes => role in studentHomes);
  const staff = roles.filter((role): role is keyof typeof staffHomes => role in staffHomes);
  if (student.length + staff.length > 1) return '/akun';
  if (student.length === 1) return studentHomes[student[0]];
  if (staff.length === 1) return staffHomes[staff[0]];
  return '/status';
}
