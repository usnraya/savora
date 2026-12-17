import type { StudentType } from '@/components/student-app/student-shell';
import { writeResponse } from '@/app/murid-actions';
import { notFound } from 'next/navigation';
import { EyeOff, MessageCircle } from 'lucide-react';
import { z } from 'zod';
import { KindForm } from '@/components/student-app/kind-form';
import { StudentFlash, StudentTitle } from '@/components/student-app/student-ui';
import { SupportButtons, loadSupports } from '@/components/student-app/views/safe-space';
import styles from '@/components/student-app/teen.module.css';
import { formatDate, label, storyCategories, supports } from '@/lib/protection/labels';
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
      <StudentTitle title="Cerita teman" back={`${base}/safe-space`} />
      <StudentFlash code={pesan} />
      <article className={styles.post} style={{ marginTop: 6 }}>
        <div className={styles.postHead}>
          <span className={styles.avatar} aria-hidden="true"><EyeOff size={16} /></span>
          <div><strong>{story.alias}</strong><small>{formatDate(story.published_at)}</small></div>
          <span className={styles.topic}>{label(storyCategories, story.category)}</span>
        </div>
        <p className={styles.postBody}>{story.body}</p>
        {got.length > 0 && <p className={styles.received}>Ini ceritamu. Teman-teman mengirim: {got.map((key) => label(supports, key)).join(' · ')}.</p>}
      </article>

      <section className={styles.section} aria-labelledby="dukung">
        <h2 id="dukung">Kirim dukungan</h2>
        <p style={{ margin: '-4px 0 10px', color: '#52647a', fontSize: 13 }}>Satu ketukan cukup. Penulis tahu ada yang peduli, tanpa nama dan tanpa angka.</p>
        <SupportButtons type={type} storyId={id} sent={sent.get(id)} from="cerita" />
      </section>

      <section className={styles.section} aria-labelledby="tanggapan">
        <h2 id="tanggapan">Tanggapan</h2>
        {replies === null ? <p className={styles.empty}>Tanggapan belum dapat dimuat.</p> : replies.length === 0 ? (
          <div className={styles.empty}><MessageCircle size={24} aria-hidden="true" />Belum ada tanggapan. Kata-kata baikmu bisa berarti banyak.</div>
        ) : <ul className={styles.list}>{replies.map((reply) => <li key={reply.id} className={styles.reply}>{reply.body}</li>)}</ul>}
      </section>

      <section className={styles.compose} aria-labelledby="tulis-tanggapan">
        <h2 id="tulis-tanggapan">Tulis tanggapan</h2>
        <p>Dibaca moderator sebelum terbit. Dengarkan dulu, jangan menghakimi.</p>
        <KindForm action={writeResponse} className={styles.form}>
          <input type="hidden" name="dari" value={type} /><input type="hidden" name="id" value={id} />
          <label htmlFor="body">Tanggapanmu</label>
          <textarea id="body" name="body" required maxLength={1000} placeholder="Contoh: Aku pernah merasa begitu juga. Cerita ke guru BK cukup membantuku." />
          <button type="submit" className={styles.go}>Kirim ke moderator</button>
        </KindForm>
      </section>
    </>
  );
}
