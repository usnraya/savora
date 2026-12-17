import Link from "next/link";
import { Frame, Notice, Empty, Badge } from "@/components/protection/frame";
import styles from "@/components/protection/protection.module.css";
import { storyCategories, storyStatuses, label, formatDate } from "@/lib/protection/labels";
import { authedClient, call, guard, problem } from "@/lib/protection/rpc";
import { resubmitStory, submitStory } from "./actions";

export const dynamic = "force-dynamic";

type Published = { id: string; alias: string; category: string; body: string; published_at: string };
type Mine = { id: string; category: string; status: string; revision_message: string | null; created_at: string };

export default async function SafeSpace({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const { pesan } = await searchParams;
  const supabase = await authedClient(false);
  // Safe Space is for verified students aged 13+ in grades 7-12; the database enforces it.
  const publishedResult = await call<Published[]>(supabase, "list_published_stories");
  const published = guard(publishedResult);
  const mineResult = await call<Mine[]>(supabase, "my_stories");
  const mine = guard(mineResult);

  return (
    <Frame eyebrow="RUANG AMAN" title="Tempat bercerita yang dijaga"
      intro="Ceritamu dibaca moderator manusia sebelum terbit. Namamu tidak ditampilkan; kamu memakai nama samaran acak."
      flash={pesan} links={[{ href: "/lapor", text: "Pusat Laporan" }, { href: "/bantuan", text: "Bantuan" }]}>
      <Notice safety>Prototipe dengan akun fiktif. Jangan menulis nama asli, sekolah, alamat, nomor telepon, atau tuduhan terhadap orang tertentu. Tidak ada pesan langsung. Ruang ini bukan layanan darurat. Jika ada bahaya, gunakan <Link href="/lapor">Pusat Laporan</Link> atau minta bantuan orang dewasa tepercaya.</Notice>

      <section className={styles.section} aria-labelledby="tulis">
        <h2 id="tulis">Tulis ceritamu</h2>
        <form action={submitStory} className={styles.form}>
          <label htmlFor="category">Tentang apa?</label>
          <select id="category" name="category" className={styles.select} required defaultValue="">
            <option value="" disabled>Pilih topik</option>
            {Object.entries(storyCategories).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
          </select>
          <label htmlFor="body">Ceritamu</label>
          <textarea id="body" name="body" className={styles.textarea} required maxLength={3000} rows={6} aria-describedby="body-hint" />
          <p id="body-hint" className={styles.hint}>Maksimal 3000 karakter. Moderator meninjau sebelum terbit.</p>
          <div className={styles.actions}><button type="submit" className={styles.btn}>Kirim untuk ditinjau</button></div>
        </form>
      </section>

      <section className={styles.section} aria-labelledby="milikku">
        <h2 id="milikku">Ceritamu dan statusnya</h2>
        {!mine || mine.length === 0 ? <Empty>{mine === null ? problem(mineResult.ok ? "gagal" : mineResult.reason) : "Belum ada cerita."}</Empty> : (
          <ul className={styles.stack} style={{ listStyle: "none", padding: 0 }}>
            {mine.map((story) => (
              <li key={story.id} className={styles.card}>
                <div className={styles.row}><h3>{label(storyCategories, story.category)}</h3><Badge>{label(storyStatuses, story.status)}</Badge></div>
                <p className={styles.meta}>Dikirim {formatDate(story.created_at)}</p>
                {story.status === "needs_revision" && (
                  <>
                    <p><strong>Pesan moderator:</strong> {story.revision_message}</p>
                    <form action={resubmitStory} className={styles.form}>
                      <input type="hidden" name="id" value={story.id} />
                      <label htmlFor={`revisi-${story.id}`}>Perbaiki ceritamu</label>
                      <textarea id={`revisi-${story.id}`} name="body" className={styles.textarea} required maxLength={3000} rows={5} />
                      <div className={styles.actions}><button type="submit" className={styles.btn}>Kirim ulang</button></div>
                    </form>
                  </>
                )}
                {story.status === "published" && <p><Link href={`/lapor?cerita=${story.id}`}>Jadikan dasar laporan</Link></p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={styles.section} aria-labelledby="terbit">
        <h2 id="terbit">Cerita yang terbit</h2>
        {!published || published.length === 0 ? <Empty>{published === null ? problem(publishedResult.ok ? "gagal" : publishedResult.reason) : "Belum ada cerita yang terbit."}</Empty> : (
          <ul className={styles.stack} style={{ listStyle: "none", padding: 0 }}>
            {published.map((story) => (
              <li key={story.id} className={styles.card}>
                <div className={styles.row}><h3>{story.alias}</h3><Badge>{label(storyCategories, story.category)}</Badge></div>
                <p className={`${styles.body}`}>{story.body}</p>
                <p><Link href={`/ruang-aman/${story.id}`}>Beri dukungan atau tanggapan</Link></p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Frame>
  );
}
