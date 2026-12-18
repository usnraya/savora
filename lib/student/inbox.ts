import { caseStatuses, label, storyCategories, supports } from '@/lib/protection/labels';
import { studyTopics } from '@/lib/learning/study-content';

export type InboxArea = 'kabar' | 'safe_space' | 'komunitas' | 'lapor' | 'sekolah';
export type InboxEvent = { area: Exclude<InboxArea, 'kabar'>; kind: string; ref_id: string; detail: string | null; occurred_at: string; unread: boolean };
export type Unread = { kabar: number; safe_space: number; komunitas: number; lapor: number };
export type InboxItem = { key: string; tone: 'support' | 'ok' | 'fix' | 'no' | 'reply' | 'best' | 'report' | 'task' | 'program'; title: string; text: string; href: string; at: string; unread: boolean; count: number; fresh: number };

export const noUnread: Unread = { kabar: 0, safe_space: 0, komunitas: 0, lapor: 0 };

// Turns raw events into short Indonesian messages with a link. Supports on the same story
// on the same day are grouped ("3 dukungan") so the list stays calm.
export function inboxItems(events: InboxEvent[], base: string): InboxItem[] {
  const items: InboxItem[] = [];
  const grouped = new Map<string, InboxItem>();
  for (const e of events) {
    const topic = e.detail ? label(studyTopics, e.detail) : '';
    const category = e.detail ? label(storyCategories, e.detail) : '';
    const story = `${base}/safe-space/${e.ref_id}`;
    const post = `${base}/komunitas/${e.ref_id}`;
    let item: Omit<InboxItem, 'key' | 'at' | 'unread' | 'count' | 'fresh'> | null = null;
    switch (e.kind) {
      case 'support': {
        const key = `support:${e.ref_id}:${e.occurred_at.slice(0, 10)}`;
        const same = grouped.get(key);
        if (same) { same.count += 1; same.fresh += e.unread ? 1 : 0; same.unread ||= e.unread; same.title = `Ceritamu mendapat ${same.count} dukungan`; continue; }
        const first: InboxItem = { key, tone: 'support', title: 'Ceritamu mendapat dukungan', text: `"${label(supports, e.detail ?? '')}" dari teman.`, href: story, at: e.occurred_at, unread: e.unread, count: 1, fresh: e.unread ? 1 : 0 };
        grouped.set(key, first);
        items.push(first);
        continue;
      }
      case 'response': item = { tone: 'reply', title: 'Ada tanggapan untuk ceritamu', text: 'Sudah dibaca moderator. Lihat apa kata temanmu.', href: story }; break;
      case 'story_published': item = { tone: 'ok', title: 'Ceritamu sudah terbit', text: `${category} · sekarang bisa dibaca teman.`, href: story }; break;
      case 'story_needs_revision': item = { tone: 'fix', title: 'Ceritamu perlu diperbaiki', text: 'Baca saran moderator, lalu kirim lagi.', href: `${base}/safe-space?tab=ceritaku` }; break;
      case 'story_rejected': item = { tone: 'no', title: 'Ceritamu belum bisa terbit', text: 'Baca penjelasan moderator di Ceritaku.', href: `${base}/safe-space?tab=ceritaku` }; break;
      case 'post_published': item = { tone: 'ok', title: 'Pertanyaanmu sudah terbit', text: `${topic} · teman sekarang bisa membantu menjawab.`, href: post }; break;
      case 'post_needs_revision': item = { tone: 'fix', title: 'Pertanyaanmu perlu diperbaiki', text: 'Baca saran moderator di Punyaku.', href: `${base}/komunitas?tab=punyaku` }; break;
      case 'post_rejected': item = { tone: 'no', title: 'Pertanyaanmu belum bisa terbit', text: 'Baca penjelasan moderator di Punyaku.', href: `${base}/komunitas?tab=punyaku` }; break;
      case 'reply': item = { tone: 'reply', title: 'Pertanyaanmu dijawab', text: `${topic} · lihat jawabannya, lalu pilih yang paling membantu.`, href: post }; break;
      case 'best': item = { tone: 'best', title: 'Jawabanmu dipilih paling membantu', text: `${topic} · terima kasih sudah membantu teman.`, href: post }; break;
      case 'report_update': {
        // Several steps on one report on the same day: show the newest status once.
        const key = `report:${e.ref_id}:${e.occurred_at.slice(0, 10)}`;
        const same = grouped.get(key);
        if (same) { same.count += 1; same.fresh += e.unread ? 1 : 0; same.unread ||= e.unread; same.title = `Ada ${same.count} kabar tentang laporanmu`; continue; }
        const first: InboxItem = { key, tone: 'report', title: 'Ada kabar tentang laporanmu', text: `Status: ${label(caseStatuses, e.detail ?? '')}.`, href: `${base}/lapor/${e.ref_id}`, at: e.occurred_at, unread: e.unread, count: 1, fresh: e.unread ? 1 : 0 };
        grouped.set(key, first);
        items.push(first);
        continue;
      }
      // Written by the school's staff; the title is shown as given, the details stay in Sekolahku.
      case 'class_task': item = { tone: 'task', title: 'Ada tugas baru dari sekolah', text: e.detail ?? 'Lihat tugasnya di Sekolahku.', href: `${base}/sekolah` }; break;
      case 'school_program': item = { tone: 'program', title: 'Ada program sekolah baru', text: e.detail ?? 'Lihat programnya di Sekolahku.', href: `${base}/sekolah` }; break;
      default: item = null;
    }
    if (item) items.push({ ...item, key: `${e.kind}:${e.ref_id}:${e.occurred_at}`, at: e.occurred_at, unread: e.unread, count: 1, fresh: e.unread ? 1 : 0 });
  }
  return items;
}

// New events in a list of items (grouped items can hold several); matches the bell number.
export function freshCount(items: InboxItem[]): number {
  return items.reduce((n, i) => n + i.fresh, 0);
}

// "Hari ini", "Kemarin", or a date, in Jakarta time.
export function dayLabel(iso: string, now = new Date()): string {
  const day = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(d);
  const today = day(now);
  const yesterday = day(new Date(now.getTime() - 86_400_000));
  const value = day(new Date(iso));
  if (value === today) return 'Hari ini';
  if (value === yesterday) return 'Kemarin';
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(iso));
}

export function parseUnread(data: unknown): Unread {
  const row = Array.isArray(data) ? data[0] : null;
  if (!row || typeof row !== 'object') return noUnread;
  const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  const r = row as Record<string, unknown>;
  return { kabar: n(r.kabar), safe_space: n(r.safe_space), komunitas: n(r.komunitas), lapor: n(r.lapor) };
}
