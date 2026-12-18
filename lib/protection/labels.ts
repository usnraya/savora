export const storyCategories = {
  pertemanan: "Pertemanan",
  bullying: "Perundungan",
  cyberbullying: "Perundungan di dunia maya",
  kehidupan_sekolah: "Kehidupan sekolah",
  tekanan_akademik: "Tekanan akademik",
  dukungan: "Dukungan",
  cerita_positif: "Cerita positif",
} as const;

export const reportCategories = {
  bullying_verbal: "Perundungan verbal",
  bullying_fisik: "Perundungan fisik",
  cyberbullying: "Perundungan di dunia maya",
  pengucilan_sosial: "Dikucilkan",
  intimidasi: "Intimidasi atau ancaman",
  merasa_tidak_aman: "Merasa tidak aman",
  lainnya: "Lainnya",
} as const;

export const contactPreferences = {
  aplikasi_saja: "Hubungi lewat aplikasi saja",
  jangan_hubungi_dulu: "Jangan hubungi aku dulu",
  wali_terpercaya: "Boleh hubungi wali tepercaya",
} as const;

export const supports = {
  aku_mendukungmu: "Aku mendukungmu",
  terima_kasih_sudah_bercerita: "Terima kasih sudah bercerita",
  kamu_tidak_sendiri: "Kamu tidak sendiri",
} as const;

export const storyStatuses: Record<string, string> = {
  pending_review: "Menunggu tinjauan moderator",
  needs_revision: "Perlu diperbaiki",
  approved: "Disetujui, belum terbit",
  published: "Terbit",
  rejected: "Tidak dapat diterbitkan",
  archived: "Diarsipkan",
  draft: "Draf",
  pending: "Menunggu tinjauan moderator",
};

export const caseStatuses: Record<string, string> = {
  submitted: "Terkirim",
  received: "Diterima",
  under_assessment: "Sedang dinilai",
  action_required: "Perlu tindakan atau informasi",
  referred: "Dirujuk",
  in_progress: "Sedang ditangani",
  follow_up: "Tindak lanjut",
  closed: "Ditutup",
  reopened: "Dibuka kembali",
};

export const riskLevels: Record<string, string> = {
  pending_assessment: "Belum dinilai",
  low: "Rendah",
  medium: "Sedang",
  high: "Tinggi",
  critical: "Kritis",
};

// Mirror of private.case_transitions for form options only; the database is the authority.
// "submitted", "received" (intake) and "referred" (no longer used) are never offered to case handlers.
const transitions: Record<string, string[]> = {
  received: ["under_assessment"],
  under_assessment: ["action_required", "in_progress", "closed"],
  action_required: ["under_assessment", "in_progress", "closed"],
  referred: ["under_assessment", "in_progress", "follow_up", "closed"],
  in_progress: ["action_required", "follow_up", "closed"],
  follow_up: ["in_progress", "closed"],
  closed: ["reopened"],
  reopened: ["under_assessment", "in_progress", "closed"],
};

export function nextStatuses(current: string): string[] {
  return transitions[current] ?? [];
}

export function label(map: Readonly<Record<string, string>>, key: string | null | undefined): string {
  return (key && map[key]) || "Tidak diketahui";
}

export function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(date);
}

// Case references are stored with the project's old "ASG-" prefix. Shown everywhere (students and
// staff) with the current SAVORA prefix so both sides see the same code.
export function caseCode(reference: string): string {
  return reference.replace(/^ASG-/, 'SAV-');
}
