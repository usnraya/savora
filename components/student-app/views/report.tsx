import type { StudentType } from '@/components/student-app/student-shell';
import { sendReport } from '@/app/murid-actions';
import { FileText } from 'lucide-react';
import { Row, StudentEmpty, StudentFlash, StudentNotice, StudentTitle } from '@/components/student-app/student-ui';
import styles from '@/components/student-app/app.module.css';
import { caseStatuses, contactPreferences, formatDate, label, reportCategories, caseCode } from '@/lib/protection/labels';
import { authedClient, call, guard } from '@/lib/protection/rpc';
import { markSeen } from '@/lib/student/inbox-server';

type Item = { report_id: string; case_reference: string; category: string; status: string; created_at: string };
type Story = { id: string; status: string };

export async function ReportView({ type, searchParams }: { type: StudentType; searchParams: Promise<{ pesan?: string; cerita?: string }> }) {
  const base = `/${type}/app`;
  const { pesan, cerita } = await searchParams;
  const supabase = await authedClient(false);
  await markSeen(supabase, 'lapor');
  const items = guard(await call<Item[]>(supabase, 'my_reports'));
  const stories = await call<Story[]>(supabase, 'my_stories');
  const own = stories.ok && cerita ? stories.data.find((story) => story.id === cerita) : undefined;
  return (
    <>
      <StudentTitle title="Lapor kejadian" back={`${base}/bantuan`} subtitle="Rahasia. Bukti tidak wajib." />
      <StudentNotice safety>Jika ada bahaya sekarang, segera minta bantuan orang dewasa atau layanan darurat setempat. Ini prototipe dengan data fiktif; belum ada petugas nyata yang menerima laporan.</StudentNotice>
      <StudentFlash code={pesan} />
      <section className={styles.studentCard} aria-labelledby="buat"><h2 id="buat">Buat laporan</h2>
        <form action={sendReport} className={styles.studentForm}><input type="hidden" name="dari" value={type} />
          <label htmlFor="category">Apa yang terjadi?</label>
          <select id="category" name="category" required defaultValue=""><option value="" disabled>Pilih salah satu</option>{Object.entries(reportCategories).map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select>
          <label htmlFor="description">Ceritakan dengan kata-katamu sendiri</label>
          <textarea id="description" name="description" required maxLength={3000} />
          <fieldset><legend>Apakah kamu butuh bantuan segera?</legend><label className={styles.studentChoice}><input type="radio" name="help" value="tidak" defaultChecked /> Belum mendesak</label><label className={styles.studentChoice}><input type="radio" name="help" value="ya" /> Ya, aku butuh bantuan segera</label></fieldset>
          <fieldset><legend>Bagaimana kami boleh menghubungimu?</legend>{Object.entries(contactPreferences).map(([key, text], index) => <label key={key} className={styles.studentChoice}><input type="radio" name="contact" value={key} defaultChecked={index === 0} /> {text}</label>)}</fieldset>
          <label className={styles.studentChoice}><input type="checkbox" name="staff" /> Ini melibatkan guru atau staf sekolah</label>
          {own && (<><input type="hidden" name="story" value={own.id} /><label className={styles.studentChoice}><input type="checkbox" name="confirm" /> Aku setuju menyertakan ceritaku di Safe Space pada laporan ini</label></>)}
          <button type="submit" className={styles.studentButton}>Kirim laporan</button>
        </form>
      </section>
      <section className={styles.studentSection} aria-labelledby="riwayat"><h2 id="riwayat">Laporanmu</h2>
        {!items || items.length === 0 ? <StudentEmpty>Belum ada laporan.</StudentEmpty> : (
          <>
            <ul className={styles.studentList}>{items.slice(0, 3).map((item) => <li key={item.report_id}><ReportRow item={item} base={base} /></li>)}</ul>
            {items.length > 3 && (
              <details className={styles.moreList}>
                <summary>Lihat semua laporan ({items.length})</summary>
                <ul className={styles.studentList}>{items.slice(3).map((item) => <li key={item.report_id}><ReportRow item={item} base={base} /></li>)}</ul>
              </details>
            )}
          </>
        )}
      </section>
    </>
  );
}

// Whole row opens the report's progress; newest first (my_reports order).
function ReportRow({ item, base }: { item: Item; base: string }) {
  return <Row href={`${base}/lapor/${item.report_id}`} icon={<FileText size={22} aria-hidden="true" />} title={label(reportCategories, item.category)}
    text={`${formatDate(item.created_at)} · ${caseCode(item.case_reference)}`} badge={label(caseStatuses, item.status)} />;
}
