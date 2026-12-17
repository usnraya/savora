import { notFound } from "next/navigation";
import { z } from "zod";
import { Frame, Notice, Empty, Badge } from "@/components/protection/frame";
import styles from "@/components/protection/protection.module.css";
import { storyCategories, supports, label, formatDate } from "@/lib/protection/labels";
import { authedClient, call, guard } from "@/lib/protection/rpc";
import { sendResponse, sendSupport } from "../actions";

export const dynamic = "force-dynamic";

type Published = { id: string; alias: string; category: string; body: string; published_at: string };
type Reply = { id: string; body: string; published_at: string };

export default async function StoryPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ pesan?: string }>;
}) {
  const { id } = await params;
  const { pesan } = await searchParams;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const supabase = await authedClient(false);
  const stories = guard(await call<Published[]>(supabase, "list_published_stories"));
  const story = stories?.find((s) => s.id === id);
  if (!story) notFound();
  const replies = guard(await call<Reply[]>(supabase, "list_published_responses", { p_story_id: id }));

  return (
    <Frame eyebrow="RUANG AMAN" title={story.alias} flash={pesan} links={[{ href: "/ruang-aman", text: "Semua cerita" }]}>
      <p><Badge>{label(storyCategories, story.category)}</Badge> <span className={styles.meta}>Terbit {formatDate(story.published_at)}</span></p>
      <article className={`${styles.card} ${styles.body}`} style={{ marginTop: 16 }}>{story.body}</article>

      <section className={styles.section} aria-labelledby="dukung">
        <h2 id="dukung">Beri dukungan</h2>
        <p className={styles.hint}>Pilihan dukungan tidak dihitung atau ditampilkan kepada siapa pun.</p>
        <div className={styles.actions} style={{ marginTop: 12 }}>
          {Object.entries(supports).map(([key, text]) => (
            <form key={key} action={sendSupport}>
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="support" value={key} />
              <button type="submit" className={styles.btnQuiet}>{text}</button>
            </form>
          ))}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="tanggapan">
        <h2 id="tanggapan">Tanggapan</h2>
        <Notice>Tanggapan dibaca moderator sebelum terbit. Tulislah dengan baik dan tanpa menyebut nama.</Notice>
        {!replies || replies.length === 0 ? <div style={{ marginTop: 16 }}><Empty>Belum ada tanggapan yang terbit.</Empty></div> : (
          <ul className={styles.stack} style={{ listStyle: "none", padding: 0 }}>
            {replies.map((reply) => <li key={reply.id} className={`${styles.card} ${styles.body}`}>{reply.body}</li>)}
          </ul>
        )}
        <form action={sendResponse} className={styles.form}>
          <input type="hidden" name="id" value={id} />
          <label htmlFor="body">Tulis tanggapan</label>
          <textarea id="body" name="body" className={styles.textarea} required maxLength={1000} rows={4} />
          <div className={styles.actions}><button type="submit" className={styles.btn}>Kirim untuk ditinjau</button></div>
        </form>
      </section>
    </Frame>
  );
}
