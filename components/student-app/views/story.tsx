import type { StudentType } from '@/components/student-app/student-shell';
import { writeResponse } from '@/app/murid-actions';
import { notFound } from 'next/navigation';
import { HeartHandshake, MessageCircle, MessagesSquare, PenLine, Quote, Send, ShieldCheck } from 'lucide-react';
import { z } from 'zod';
import { KindForm } from '@/components/student-app/kind-form';
import { StudentFlash, StudentTitle } from '@/components/student-app/student-ui';
import { SafetyCard, SupportButtons, TopicBadge, TopicChip, loadSupports } from '@/components/student-app/views/safe-space';
import styles from '@/components/student-app/teen.module.css';
import { formatDate, label, supports } from '@/lib/protection/labels';
import { authedClient, call, guard } from '@/lib/protection/rpc';
import { markSeen } from '@/lib/student/inbox-server';

type Published = { id: string; alias: string; category: string; body: string; published_at: string };
type Reply = { id: string; body: string; published_at: string };

export async function StoryView({ type, params, searchParams }: { type: StudentType; params: Promise<{ id: string }>; searchParams: Promise<{ pesan?: string }> }) {
  const base = `/${type}/app`;
  const { id } = await params;
  const { pesan } = await searchParams;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const supabase = await authedClient(false);
  await markSeen(supabase, 'safe_space');
  const story = guard(await call<Published[]>(supabase, 'list_published_stories'))?.find((item) => item.id === id);
  if (!story) notFound();
  const [replies, { sent, received }] = await Promise.all([
    call<Reply[]>(supabase, 'list_published_responses', { p_story_id: id }).then(guard),
    loadSupports(supabase),
  ]);
  const got = received.get(id) ?? [];
  return (
    <>
      <StudentTitle title="Cerita teman" subtitle="Baca dengan hati, tanggapi dengan baik." back={`${base}/safe-space`} />
      <StudentFlash code={pesan} />
      <article className={`${styles.ssCard} ${styles.ssStory}`} aria-labelledby="penulis">
        <div className={styles.ssCardHead}>
          <TopicBadge topic={story.category} />
          <div><strong id="penulis">{story.alias}</strong><small>Nama samaran · {formatDate(story.published_at)}</small></div>
        </div>
        <TopicChip topic={story.category} />
        <div className={styles.ssQuote}>
          <Quote size={22} aria-hidden="true" />
          <p className={styles.ssBody}>{story.body}</p>
        </div>
        {got.length > 0 && <p className={styles.received}><HeartHandshake size={16} aria-hidden="true" /> <span>Ini ceritamu. Teman-teman mengirim: {got.map((key) => label(supports, key)).join(' · ')}.</span></p>}
      </article>

      <section className={`${styles.ssPanel}`} aria-labelledby="dukung">
        <div className={styles.ssPanelHead}>
          <span className={`${styles.ssHeadIcon} ${styles.t_pink}`} aria-hidden="true"><HeartHandshake size={20} /></span>
          <div>
            <h2 id="dukung">Kirim dukungan</h2>
            <p>Satu ketukan cukup. Penulis tahu ada yang peduli, tanpa nama dan tanpa angka.</p>
          </div>
        </div>
        <SupportButtons type={type} storyId={id} sent={sent.get(id)} from="cerita" />
      </section>

      <section className={styles.ssPanel} aria-labelledby="tanggapan">
        <div className={styles.ssPanelHead}>
          <span className={styles.ssHeadIcon} aria-hidden="true"><MessagesSquare size={20} /></span>
          <div>
            <h2 id="tanggapan">Tanggapan</h2>
            <p>Hanya tanggapan yang sudah dibaca moderator yang tampil.</p>
          </div>
        </div>
        {replies === null ? <p className={styles.empty}>Tanggapan belum dapat dimuat.</p> : replies.length === 0 ? (
          <div className={styles.empty}><span className={styles.ssEmptyIcon} aria-hidden="true"><MessageCircle size={24} /></span><strong>Belum ada tanggapan</strong>Kata-kata baikmu bisa berarti banyak.</div>
        ) : (
          <ul className={styles.ssReplies}>{replies.map((reply) => (
            <li key={reply.id}>
              <span className={styles.ssReplyIcon} aria-hidden="true"><MessageCircle size={16} /></span>
              <div><p>{reply.body}</p><small>Teman · {formatDate(reply.published_at)}</small></div>
            </li>
          ))}</ul>
        )}
      </section>

      <section className={styles.compose} aria-labelledby="tulis-tanggapan">
        <div className={styles.ssComposeHead}>
          <span className={styles.ssHeadIcon} aria-hidden="true"><PenLine size={20} /></span>
          <div>
            <h2 id="tulis-tanggapan">Tulis tanggapan</h2>
            <p><ShieldCheck size={14} aria-hidden="true" className={styles.inlineIcon} /> Dibaca moderator sebelum terbit. Dengarkan dulu, jangan menghakimi.</p>
          </div>
        </div>
        <KindForm action={writeResponse} className={styles.form}>
          <input type="hidden" name="dari" value={type} /><input type="hidden" name="id" value={id} />
          <label htmlFor="body">Tanggapanmu</label>
          <textarea id="body" name="body" required maxLength={1000} placeholder="Contoh: Aku pernah merasa begitu juga. Cerita ke guru BK cukup membantuku." />
          <button type="submit" className={styles.go}><Send size={16} aria-hidden="true" /> Kirim ke moderator</button>
        </KindForm>
      </section>

      <SafetyCard base={base} />
    </>
  );
}
