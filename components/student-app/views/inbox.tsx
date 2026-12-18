import Link from 'next/link';
import { Award, BellOff, CheckCircle2, ChevronRight, ClipboardList, FileText, HeartHandshake, Megaphone, MessageCircle, PencilLine, XCircle } from 'lucide-react';
import type { StudentType } from '@/components/student-app/student-shell';
import { StudentTitle } from '@/components/student-app/student-ui';
import styles from '@/components/student-app/teen.module.css';
import { formatDate } from '@/lib/protection/labels';
import { authedClient, call, guard } from '@/lib/protection/rpc';
import { dayLabel, freshCount, inboxItems, type InboxEvent, type InboxItem } from '@/lib/student/inbox';
import { markSeen } from '@/lib/student/inbox-server';

const icons: Record<InboxItem['tone'], React.ReactNode> = {
  support: <HeartHandshake size={20} aria-hidden="true" />,
  ok: <CheckCircle2 size={20} aria-hidden="true" />,
  fix: <PencilLine size={20} aria-hidden="true" />,
  no: <XCircle size={20} aria-hidden="true" />,
  reply: <MessageCircle size={20} aria-hidden="true" />,
  best: <Award size={20} aria-hidden="true" />,
  report: <FileText size={20} aria-hidden="true" />,
  task: <ClipboardList size={20} aria-hidden="true" />,
  program: <Megaphone size={20} aria-hidden="true" />,
};

// The student's inbox. Loaded first (so new items are highlighted), then marked as seen.
export async function InboxView({ type }: { type: StudentType }) {
  const base = `/${type}/app`;
  const supabase = await authedClient(false);
  const events = guard(await call<InboxEvent[]>(supabase, 'my_inbox'));
  if (events) await markSeen(supabase, 'kabar');
  const items = events ? inboxItems(events, base) : null;
  const days: { label: string; items: InboxItem[] }[] = [];
  for (const item of items ?? []) {
    const label = dayLabel(item.at);
    const last = days[days.length - 1];
    if (last && last.label === label) last.items.push(item); else days.push({ label, items: [item] });
  }
  const fresh = items ? freshCount(items) : 0;
  return (
    <>
      <StudentTitle title="Kabar" subtitle={fresh > 0 ? `${fresh} kabar baru untukmu` : 'Kabar tentang tugas sekolah, cerita, pertanyaan, dan laporanmu.'} />
      {items === null ? (
        <div className={styles.empty} style={{ marginTop: 14 }}>Kabar belum dapat dimuat. Coba lagi sebentar lagi.</div>
      ) : items.length === 0 ? (
        <div className={styles.empty} style={{ marginTop: 14 }}><BellOff size={26} aria-hidden="true" />Belum ada kabar. Kalau ada tugas dari sekolah, ceritamu didukung, pertanyaanmu dijawab, atau laporanmu diperbarui, kabarnya muncul di sini.</div>
      ) : days.map((day) => (
        <section key={day.label} className={styles.section} aria-label={day.label}>
          <h2 className={styles.dayHead}>{day.label}</h2>
          <ul className={styles.inbox}>
            {day.items.map((item) => (
              <li key={item.key}>
                <Link href={item.href} className={`${styles.inboxItem} ${item.unread ? styles.inboxNew : ''}`}>
                  <span className={`${styles.inboxIcon} ${styles[`n_${item.tone}`]}`}>{icons[item.tone]}</span>
                  <span className={styles.inboxBody}>
                    <strong>{item.unread && <span className={styles.srOnly}>Baru: </span>}{item.title}</strong>
                    <small>{item.text}</small>
                    <time dateTime={item.at}>{formatDate(item.at)}</time>
                  </span>
                  <ChevronRight size={18} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
