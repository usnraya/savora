import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { SdIcon, type SdIconName } from '@/components/student-app/sd-icon';
import { AppHeader, Empty } from '@/components/student-app/ui';
import styles from '@/components/student-app/app.module.css';
import { challenges, quizzes, type ChallengeId } from '@/lib/learning/content';
import { sdLessons, specialOrder, subjectOrder } from '@/lib/learning/sd-lessons';
import { loadPlan, loadProgress } from '@/lib/learning/server';
import { formatDate } from '@/lib/protection/labels';
import { authedClient, call, guard } from '@/lib/protection/rpc';
import { dayLabel, freshCount, inboxItems, type InboxEvent, type InboxItem } from '@/lib/student/inbox';
import { markSeen } from '@/lib/student/inbox-server';

export const dynamic = 'force-dynamic';

type Reminder = { key: string; href: string; icon: SdIconName; tone: string; title: string; text: string };

// SD Kabar: news from the child's school (tasks, programs) and their own reports, then friendly reminders
// worked out from their progress. Loaded first so new items are highlighted, then marked as seen.
export default async function SdKabar() {
  const supabase = await authedClient(false);
  const [eventsResult, progress, plan] = await Promise.all([call<InboxEvent[]>(supabase, 'my_inbox'), loadProgress(supabase), loadPlan()]);
  const events = guard(eventsResult);
  if (events) await markSeen(supabase, 'kabar');
  const items = events ? inboxItems(events.filter((e) => e.area === 'lapor' || e.area === 'sekolah'), '/sd/app') : null;
  const days: { label: string; items: InboxItem[] }[] = [];
  for (const item of items ?? []) {
    const label = dayLabel(item.at);
    const last = days[days.length - 1];
    if (last && last.label === label) last.items.push(item); else days.push({ label, items: [item] });
  }
  const fresh = items ? freshCount(items) : 0;

  const reminders: Reminder[] = [];
  const order = (Object.keys(challenges) as ChallengeId[]).filter((id) => plan.challenges.includes(id));
  const claimable = progress?.claimable_challenges.find((id): id is ChallengeId => order.includes(id as ChallengeId));
  if (claimable) reminders.push({ key: 'hadiah', href: '/sd/app/bermain?tab=tantangan', icon: 'hadiah', tone: 'sun', title: 'Hadiah misi siap diambil!', text: `${challenges[claimable].title} · ambil ${challenges[claimable].xp} XP-mu.` });
  const lessonId = [...subjectOrder, ...specialOrder].find((id) => plan.quizzes.includes(id) && !progress?.completed_quizzes.includes(id));
  if (lessonId) reminders.push({ key: 'belajar', href: quizzes[lessonId].href, icon: 'lanjut-belajar', tone: 'sky', title: 'Lanjut belajar', text: `${sdLessons[lessonId].subject} · ${sdLessons[lessonId].title}` });

  return (
    <>
      <AppHeader title="Kabar" back="/sd/app" />
      <p className={styles.muted} style={{ margin: '4px 0 0' }}>{fresh > 0 ? `Ada ${fresh} kabar baru untukmu.` : 'Kabar untukmu ada di sini. Hanya kamu yang bisa melihatnya.'}</p>

      <section className={styles.section} aria-labelledby="kabar-laporan">
        <h2 id="kabar-laporan">Kabar untukmu</h2>
        {items === null ? <Empty>Kabar belum dapat dimuat. Coba lagi sebentar lagi.</Empty>
          : items.length === 0 ? <Empty>Belum ada kabar. Kalau ada tugas dari sekolah atau laporanmu diperbarui, kabarnya muncul di sini.</Empty>
          : days.map((day) => (
            <div key={day.label}>
              <h3 className={styles.kabarDay}>{day.label}</h3>
              <ul className={`${styles.list} ${styles.single}`}>
                {day.items.map((item) => (
                  <li key={item.key}>
                    <Link href={item.href} className={`${styles.row} ${item.unread ? styles.kabarNew : ''}`}>
                      <span className={`${styles.bubble} ${item.tone === 'task' ? styles.sky : item.tone === 'program' ? styles.sun : styles.mint}`}><SdIcon name={item.tone === 'task' ? 'belajar' : item.tone === 'program' ? 'misi' : 'bantuan'} size={44} /></span>
                      <span className={styles.rowBody}>
                        <strong>{item.title}{item.unread && <span className={styles.newTag}>Baru</span>}</strong>
                        <small>{item.text}</small>
                        <small><time dateTime={item.at}>{formatDate(item.at)}</time></small>
                      </span>
                      <ChevronRight className={styles.rowEnd} size={22} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
      </section>

      {reminders.length > 0 && (
        <section className={styles.section} aria-labelledby="pengingat">
          <h2 id="pengingat">Pengingat untukmu</h2>
          <ul className={`${styles.list} ${styles.single}`}>
            {reminders.map((r) => (
              <li key={r.key}>
                <Link href={r.href} className={styles.row}>
                  <span className={`${styles.bubble} ${styles[r.tone]}`}><SdIcon name={r.icon} size={44} /></span>
                  <span className={styles.rowBody}><strong>{r.title}</strong><small>{r.text}</small></span>
                  <ChevronRight className={styles.rowEnd} size={22} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className={styles.notice}>Kalau kamu takut atau dalam bahaya, jangan tunggu kabar. Ceritakan sekarang ke orang dewasa yang kamu percaya.</p>
    </>
  );
}
