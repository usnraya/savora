export const studyTopics = {
  matematika: 'Matematika',
  bahasa_indonesia: 'Bahasa Indonesia',
  ipa: 'IPA',
  ips: 'IPS',
  bahasa_inggris: 'Bahasa Inggris',
} as const;
export type StudyTopic = keyof typeof studyTopics;
export const studyStatuses: Record<string, string> = {
  pending_review: 'Menunggu tinjauan moderator',
  needs_revision: 'Perlu diperbaiki',
  published: 'Terbit',
  rejected: 'Tidak dapat diterbitkan',
};
