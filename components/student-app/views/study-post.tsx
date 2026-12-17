import type { StudentType } from '@/components/student-app/student-shell';
import { markBest, replyPost } from '@/app/murid-actions';
import { notFound } from 'next/navigation';
import { Award, Lightbulb } from 'lucide-react';
import { z } from 'zod';
import { KindForm } from '@/components/student-app/kind-form';
import { StudentFlash, StudentTitle } from '@/components/student-app/student-ui';
import styles from '@/components/student-app/teen.module.css';
import { studyTopics } from '@/lib/learning/study-content';
import { formatDate, label } from '@/lib/protection/labels';
import { authedClient, call, guard } from '@/lib/protection/rpc';
import { markSeen } from '@/lib/student/inbox-server';
import { topicTone } from '@/components/student-app/lesson-meta';

type Post = { id: string; alias: string; topic: string; body: string; published_at: string; is_mine?: boolean; best_reply_id?: string | null };
type Reply = { id: string; body: string; published_at: string; is_best?: boolean; is_mine?: boolean };

const initials = (alias: string) => alias.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase();

export async function StudyPostView({ type, params, searchParams }: { type: StudentType; params: Promise<{ id: string }>; searchParams: Promise<{ pesan?: string }> }) {
  const base = `/${type}/app`;
  const { id } = await params;
  const { pesan } = await searchParams;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const supabase = await authedClient(false);
  await markSeen(supabase, 'komunitas');
  // study_post_detail (migration 30) says whether the viewer asked it; older databases fall back to the list.
  const detail = await call<Post[]>(supabase, 'study_post_detail', { p_post_id: id });
  const post = detail.ok ? detail.data[0] : guard(await call<Post[]>(supabase, 'list_study_posts'))?.find((item) => item.id === id);
  if (!post) notFound();
  const replies = guard(await call<Reply[]>(supabase, 'list_study_replies', { p_post_id: id }));
  return (
    <>
      <StudentTitle title="Pertanyaan" back={`${base}/komunitas`} />
      <StudentFlash code={pesan} />
      <article className={styles.post} style={{ marginTop: 6 }}>
        <div className={styles.postHead}>
          <span className={styles.avatar} aria-hidden="true">{initials(post.alias)}</span>
          <div><strong>{post.alias}</strong><small>{formatDate(post.published_at)}</small></div>
          <span className={`${styles.topic} ${topicTone(type, post.topic)}`}>{label(studyTopics, post.topic)}</span>
        </div>
        <p className={styles.postBody}>{post.body}</p>
      </article>

      <section className={styles.section} aria-labelledby="jawaban">
        <h2 id="jawaban">Jawaban teman{replies && replies.length > 0 ? ` (${replies.length})` : ''}</h2>
        {replies === null ? <p className={styles.empty}>Jawaban belum dapat dimuat.</p> : replies.length === 0 ? (
          <div className={styles.empty}><Lightbulb size={24} aria-hidden="true" />Belum ada jawaban. Kamu bisa jadi yang pertama membantu.</div>
        ) : (
          <>
            {post.is_mine && !post.best_reply_id && <p className={styles.searchNote}>Ini pertanyaanmu. Pilih jawaban yang paling membantu, supaya penjawabnya tahu dan teman lain cepat menemukannya.</p>}
            <ul className={styles.list}>{replies.map((reply) => (
              <li key={reply.id} className={`${styles.reply} ${reply.is_best ? styles.replyBest : ''}`}>
                {reply.is_best && <span className={styles.bestTag}><Award size={12} aria-hidden="true" /> Paling membantu</span>}
                <div>{reply.body}</div>
                <div className={styles.replyFoot}>
                  <small>{reply.is_mine ? 'Jawabanmu · ' : ''}{formatDate(reply.published_at)}</small>
                  {post.is_mine && !reply.is_mine && (
                    <form action={markBest}>
                      <input type="hidden" name="dari" value={type} /><input type="hidden" name="id" value={post.id} />
                      <input type="hidden" name="reply" value={reply.is_best ? 'hapus' : reply.id} />
                      <button type="submit" className={styles.small} aria-pressed={reply.is_best ? true : false}>
                        <Award size={15} aria-hidden="true" /> {reply.is_best ? 'Batalkan pilihan' : 'Paling membantu'}
                      </button>
                    </form>
                  )}
                </div>
              </li>
            ))}</ul>
          </>
        )}
      </section>

      {!post.is_mine && (
      <section className={styles.compose} aria-labelledby="bantu">
        <h2 id="bantu">Bantu jawab</h2>
        <p>Jelaskan langkahnya supaya temanmu paham. Jawaban dibaca moderator sebelum terbit.</p>
        <KindForm action={replyPost} className={styles.form}>
          <input type="hidden" name="dari" value={type} /><input type="hidden" name="id" value={id} />
          <label htmlFor="body">Jawabanmu</label>
          <textarea id="body" name="body" required maxLength={1000} placeholder="Contoh: Kurangi 3 di kedua ruas dulu, jadi 2x = 8. Lalu bagi 2, jadi x = 4." />
          <button type="submit" className={styles.go}>Kirim ke moderator</button>
        </KindForm>
      </section>
      )}
    </>
  );
}
