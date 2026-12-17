export const roles = {
  sd: { label: "SD", audience: "Pelajar SD", authRole: "student_sd" },
  smp: { label: "SMP", audience: "Pelajar SMP", authRole: "student_smp" },
  sma: { label: "SMA", audience: "Pelajar SMA", authRole: "student_sma" },
  sekolah: { label: "Sekolah", audience: "Sekolah", authRole: "school" },
  pemerintah: { label: "Pemerintah", audience: "Pemerintah", authRole: "government" },
} as const;

export type WorkspaceRole = keyof typeof roles;

export function isWorkspaceRole(role: string): role is WorkspaceRole {
  return Object.hasOwn(roles, role);
}
