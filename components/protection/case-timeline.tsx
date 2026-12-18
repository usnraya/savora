import { authedClient, call } from '@/lib/protection/rpc';
import { caseStatuses, formatDate, label, riskLevels } from '@/lib/protection/labels';
import styles from './case-timeline.module.css';

type Entry = { at: string; kind: 'status' | 'risk' | 'note' | 'assigned'; actor: string; from_status: string | null; to_status: string | null; body: string | null; student_message: string | null };

const actors: Record<string, string> = { student: 'Pelapor', school: 'Sekolah', government: 'Pusat Perlindungan', intake: 'Tim penerimaan', independent: 'Peninjau independen' };

function describe(e: Entry): { title: string; body: string | null } {
  if (e.kind === 'note') return { title: 'Catatan internal', body: e.body };
  if (e.kind === 'assigned') return { title: 'Petugas Pusat Perlindungan ditugaskan', body: null };
  if (e.kind === 'risk') {
    const match = /^Risiko: ([a-z_]+)\. ?([\s\S]*)$/.exec(e.body ?? '');
    return { title: `Risiko ditetapkan: ${label(riskLevels, match?.[1])}`, body: match ? match[2] || null : e.body };
  }
  if (e.to_status === 'referred') return { title: 'Dirujuk ke Pusat Perlindungan', body: e.body };
  return { title: e.from_status ? `Status: ${label(caseStatuses, e.from_status)} → ${label(caseStatuses, e.to_status)}` : `Status: ${label(caseStatuses, e.to_status)}`, body: e.body };
}

// The shared history of one case for the professionals assigned to it: the referring school and the
// government officer see the same entries. Roles only, never names. Hidden if the database refuses.
export async function CaseTimeline({ caseId }: { caseId: string }) {
  const result = await call<Entry[]>(await authedClient(false), 'case_timeline', { p_case_id: caseId });
  if (!result.ok) return null;
  return (
    <section className={styles.box} aria-labelledby={`riwayat-${caseId}`}>
      <h2 id={`riwayat-${caseId}`}>Riwayat koordinasi</h2>
      <p className={styles.note}>Terlihat oleh petugas sekolah dan Pusat Perlindungan yang menangani kasus ini. Tidak terlihat oleh pelapor, kecuali bagian &quot;Pesan ke pelapor&quot;.</p>
      {result.data.length === 0 ? <p className={styles.empty}>Belum ada riwayat.</p> : (
        <ol className={styles.list}>{result.data.map((e, i) => {
          const { title, body } = describe(e);
          const tone = e.actor === 'school' ? styles.school : e.actor === 'government' ? styles.government : styles.other;
          return (
            <li key={`${e.at}-${i}`} className={`${styles.item} ${tone}`}>
              <span className={styles.meta}><span className={styles.actor}>{actors[e.actor] ?? 'Petugas'}</span><time dateTime={e.at}>{formatDate(e.at)}</time></span>
              <strong>{title}</strong>
              {body && <p className={styles.body}>{body}</p>}
              {e.student_message && <p className={styles.message}>Pesan ke pelapor: {e.student_message}</p>}
            </li>
          );
        })}</ol>
      )}
    </section>
  );
}
