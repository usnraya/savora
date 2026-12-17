import { Frame, Notice, Empty, Badge } from "@/components/protection/frame";
import styles from "@/components/protection/protection.module.css";
import { storyCategories, storyStatuses, label, formatDate } from "@/lib/protection/labels";
import { authedClient, call, guard, problem } from "@/lib/protection/rpc";
import { decideResponse, decideStory, noteStory } from "./actions";

export const dynamic = "force-dynamic";

type Item = { kind: "story" | "response"; item_id: string; story_id: string; category: string | null; body: string; status: string; created_at: string };

export default async function Moderation({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const { pesan } = await searchParams;
  const supabase = await authedClient(false, "/portal");
  const result = await call<Item[]>(supabase, "moderation_queue");
  const loaded = guard(result);
  const queue = loaded ?? [];

  return (
    <Frame eyebrow="MODERASI RUANG AMAN" title="Antrean moderasi" wide flash={pesan} links={[{ href: "/moderasi/belajar", text: "Study Circle" }]}
      intro="Tinjau cerita dan tanggapan sebelum terbit. Penulis tidak ditampilkan di layar ini.">
      <Notice safety>Tolak atau minta perbaikan bila ada nama, sekolah, kontak, tuduhan terhadap orang tertentu, atau tanda bahaya. Untuk tanda bahaya, tidak ada proses nyata di prototipe ini; arahkan lewat prosedur safeguarding yang berlaku saat sistem sungguhan dipakai.</Notice>
      {queue.length === 0 ? <div style={{ marginTop: 24 }}><Empty>{loaded === null ? problem(result.ok ? "gagal" : result.reason) : "Tidak ada item yang menunggu."}</Empty></div> : (
        <ul className={styles.stack} style={{ listStyle: "none", padding: 0 }}>
          {queue.map((item) => (
            <li key={`${item.kind}-${item.item_id}`} className={styles.card}>
              <div className={styles.row}>
                <h2>{item.kind === "story" ? "Cerita" : "Tanggapan"}{item.category ? ` · ${label(storyCategories, item.category)}` : ""}</h2>
                <Badge>{item.kind === "story" ? label(storyStatuses, item.status) : "Menunggu tinjauan"}</Badge>
              </div>
              <p className={styles.meta}>Masuk {formatDate(item.created_at)}</p>
              <p className={styles.body}>{item.body}</p>
              {item.kind === "story" ? (
                <>
                  <form action={decideStory} className={styles.form}>
                    <input type="hidden" name="id" value={item.item_id} />
                    <label htmlFor={`msg-${item.item_id}`}>Pesan untuk penulis (wajib bila meminta perbaikan)</label>
                    <textarea id={`msg-${item.item_id}`} name="message" className={styles.textarea} maxLength={1000} rows={2} />
                    <div className={styles.actions}>
                      {item.status === "pending_review" && <button className={styles.btnQuiet} name="decision" value="approve">Setujui</button>}
                      <button className={styles.btn} name="decision" value="publish">Terbitkan</button>
                      {item.status === "pending_review" && <button className={styles.btnQuiet} name="decision" value="request_revision">Minta perbaikan</button>}
                      <button className={styles.btnQuiet} name="decision" value="reject">Tolak</button>
                    </div>
                  </form>
                  <details className={styles.details}>
                    <summary>Catatan internal</summary>
                    <form action={noteStory} className={styles.form}>
                      <input type="hidden" name="id" value={item.item_id} />
                      <label htmlFor={`note-${item.item_id}`}>Catatan (tidak terlihat pelajar)</label>
                      <textarea id={`note-${item.item_id}`} name="note" className={styles.textarea} required maxLength={1000} rows={2} />
                      <div className={styles.actions}><button type="submit" className={styles.btnQuiet}>Simpan catatan</button></div>
                    </form>
                  </details>
                </>
              ) : (
                <form action={decideResponse} className={styles.actions} style={{ marginTop: 12 }}>
                  <input type="hidden" name="id" value={item.item_id} />
                  <button className={styles.btn} name="decision" value="approve">Setujui</button>
                  <button className={styles.btnQuiet} name="decision" value="reject">Tolak</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </Frame>
  );
}
