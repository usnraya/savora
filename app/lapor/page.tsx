import Link from "next/link";
import { Frame, Notice, Empty, Badge } from "@/components/protection/frame";
import styles from "@/components/protection/protection.module.css";
import { contactPreferences, reportCategories, caseStatuses, label, formatDate, caseCode } from "@/lib/protection/labels";
import { authedClient, call, guard, problem } from "@/lib/protection/rpc";
import { submitReport } from "./actions";

export const dynamic = "force-dynamic";

type Item = { report_id: string; case_reference: string; category: string; status: string; created_at: string; updated_at: string };
type Story = { id: string; category: string; status: string };

export default async function ReportPage({ searchParams }: { searchParams: Promise<{ pesan?: string; cerita?: string }> }) {
  const { pesan, cerita } = await searchParams;
  const supabase = await authedClient(false);
  const mine = await call<Item[]>(supabase, "my_reports");
  const items = guard(mine);
  const stories = await call<Story[]>(supabase, "my_stories");
  // Only an owned story is offered for transfer; the database re-checks ownership.
  const ownStory = stories.ok && cerita ? stories.data.find((s) => s.id === cerita) : undefined;

  return (
    <Frame eyebrow="PUSAT LAPORAN RAHASIA" title="Laporkan sesuatu yang membuatmu tidak aman"
      intro="Kamu boleh melapor kapan saja. Bukti tidak wajib. Laporan ini hanya dilihat oleh orang yang berwenang menanganinya."
      flash={pesan} links={[{ href: "/ruang-aman", text: "Ruang Aman" }, { href: "/bantuan", text: "Bantuan" }]}>
      <Notice safety>Ini prototipe demonstrasi dengan akun fiktif. Jangan tulis data nyata. Jika ada bahaya sekarang, segera minta bantuan orang dewasa tepercaya atau layanan darurat setempat. Aplikasi ini bukan layanan darurat.</Notice>

      <section className={styles.section} aria-labelledby="form">
        <h2 id="form">Buat laporan</h2>
        <form action={submitReport} className={styles.form}>
          <label htmlFor="category">Apa yang terjadi?</label>
          <select id="category" name="category" className={styles.select} required defaultValue="">
            <option value="" disabled>Pilih salah satu</option>
            {Object.entries(reportCategories).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
          </select>

          <label htmlFor="description">Ceritakan dengan kata-katamu sendiri</label>
          <textarea id="description" name="description" className={styles.textarea} required maxLength={3000} rows={6} aria-describedby="description-hint" />
          <p id="description-hint" className={styles.hint}>Maksimal 3000 karakter. Tidak perlu bukti.</p>

          <fieldset className={styles.choices}>
            <legend className={styles.legend}>Apakah kamu butuh bantuan segera?</legend>
            <label className={styles.choice}><input type="radio" name="help" value="tidak" defaultChecked /> Belum mendesak</label>
            <label className={styles.choice}><input type="radio" name="help" value="ya" /> Ya, aku butuh bantuan segera</label>
          </fieldset>

          <fieldset className={styles.choices}>
            <legend className={styles.legend}>Bagaimana kami boleh menghubungimu?</legend>
            {Object.entries(contactPreferences).map(([key, text], index) => (
              <label key={key} className={styles.choice}><input type="radio" name="contact" value={key} defaultChecked={index === 0} /> {text}</label>
            ))}
          </fieldset>

          <label className={styles.choice}><input type="checkbox" name="staff" /> Ini melibatkan guru atau staf sekolah</label>
          <p className={styles.hint}>Jika dicentang, laporan tidak akan ditangani oleh pihak sekolah.</p>

          {ownStory && (
            <>
              <input type="hidden" name="story" value={ownStory.id} />
              <label className={styles.choice}><input type="checkbox" name="confirm" /> Aku setuju menyertakan ceritaku di Ruang Aman pada laporan ini</label>
              <p className={styles.hint}>Isi ceritamu hanya disalin bila kamu mencentang ini.</p>
            </>
          )}
          <div className={styles.actions}><button type="submit" className={styles.btn}>Kirim laporan</button></div>
        </form>
      </section>

      <section className={styles.section} aria-labelledby="riwayat">
        <h2 id="riwayat">Laporanmu</h2>
        {items === null ? <Empty>{problem(mine.ok ? "gagal" : mine.reason)}</Empty>
          : items.length === 0 ? <Empty>Belum ada laporan.</Empty>
          : <ul className={styles.stack} style={{ listStyle: "none", padding: 0 }}>
            {items.map((item) => (
              <li key={item.report_id} className={styles.card}>
                <div className={styles.row}><h3>{caseCode(item.case_reference)}</h3><Badge>{label(caseStatuses, item.status)}</Badge></div>
                <p className={styles.meta}>{label(reportCategories, item.category)} · dikirim {formatDate(item.created_at)}</p>
                <p><Link href={`/lapor/${item.report_id}`}>Lihat perkembangan</Link></p>
              </li>
            ))}
          </ul>}
      </section>
    </Frame>
  );
}
