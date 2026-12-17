import { FileText, HeartHandshake, PencilLine, UsersRound } from 'lucide-react';
import { Row } from './student-ui';
import styles from './app.module.css';
import { caseStatuses, label } from '@/lib/protection/labels';
import { authedClient, call } from '@/lib/protection/rpc';

type Item = { status: string };
type Report = { report_id: string; status: string };
type Item2 = { story_id: string };

// "Aktivitasmu" on the home screen: what changed in the student's own stories, questions and
// reports, so they do not have to open every menu to check. Hidden when there is nothing to say.
export async function Activity({ type }: { type: 'smp' | 'sma' }) {
  const base = `/${type}/app`;
  const supabase = await authedClient(false);
  const [stories, posts, reports, received] = await Promise.all([
    call<Item[]>(supabase, 'my_stories'),
    call<Item[]>(supabase, 'my_study_posts'),
    call<Report[]>(supabase, 'my_reports'),
    call<Item2[]>(supabase, 'my_received_supports'),
  ]);
  const list = <T,>(r: { ok: boolean; data?: unknown }) => (r.ok && Array.isArray(r.data) ? (r.data as T[]) : []);
  const count = (items: Item[], status: string) => items.filter((i) => i.status === status).length;
  const s = list<Item>(stories);
  const p = list<Item>(posts);
  const r = list<Report>(reports);
  const supports = list<Item2>(received).length;

  const rows: { key: string; href: string; icon: React.ReactNode; title: string; text: string }[] = [];
  const storyFix = count(s, 'needs_revision');
  const postFix = count(p, 'needs_revision');
  if (storyFix) rows.push({ key: 'sf', href: `${base}/safe-space?tab=ceritaku`, icon: <PencilLine size={22} aria-hidden="true" />, title: `${storyFix} cerita perlu kamu perbaiki`, text: 'Moderator memberi saran. Perbaiki lalu kirim lagi.' });
  if (postFix) rows.push({ key: 'pf', href: `${base}/komunitas?tab=punyaku`, icon: <PencilLine size={22} aria-hidden="true" />, title: `${postFix} pertanyaan perlu kamu perbaiki`, text: 'Lihat saran moderator di Punyaku.' });
  if (supports) rows.push({ key: 'su', href: `${base}/safe-space?tab=ceritaku`, icon: <HeartHandshake size={22} aria-hidden="true" />, title: 'Ceritamu mendapat dukungan', text: 'Ada teman yang peduli dengan ceritamu.' });
  const postLive = count(p, 'published');
  if (postLive) rows.push({ key: 'pl', href: `${base}/komunitas?tab=punyaku`, icon: <UsersRound size={22} aria-hidden="true" />, title: `${postLive} pertanyaanmu sudah terbit`, text: 'Cek jawaban dari teman.' });
  const waiting = count(s, 'pending_review') + count(p, 'pending_review');
  if (waiting) rows.push({ key: 'w', href: count(s, 'pending_review') ? `${base}/safe-space?tab=ceritaku` : `${base}/komunitas?tab=punyaku`, icon: <HeartHandshake size={22} aria-hidden="true" />, title: `${waiting} tulisan menunggu moderator`, text: 'Biasanya dibaca dulu sebelum terbit.' });
  const latest = r[0];
  if (latest) rows.push({ key: 'r', href: `${base}/lapor/${latest.report_id}`, icon: <FileText size={22} aria-hidden="true" />, title: `Laporan terbaru: ${label(caseStatuses, latest.status)}`, text: 'Lihat perkembangan laporanmu.' });

  if (rows.length === 0) return null;
  return (
    <section className={styles.studentSection} aria-labelledby="aktivitas">
      <h2 id="aktivitas">Aktivitasmu</h2>
      <ul className={styles.studentList}>{rows.slice(0, 3).map(({ key, ...row }) => <li key={key}><Row {...row} /></li>)}</ul>
    </section>
  );
}
