import { authedClient, call } from '@/lib/protection/rpc';
import { caseStatuses, formatDate, label, riskLevels } from '@/lib/protection/labels';
import styles from './case-timeline.module.css';

type Entry = { at: string; kind: 'status' | 'risk' | 'note' | 'assigned'; actor: string; from_status: string | null; to_status: string | null; body: string | null; student_message: string | null };

const actors: Record<string, string> = { student: 'Pelapor', school: 'Sekolah', intake: 'Tim penerimaan', independent: 'Peninjau independen' };

// Cases are no longer referred to the government; older demo entries about referrals stay hidden.
const shown = (e: Entry) => e.actor !== 'government' && e.kind !== 'assigned' && e.to_status !== 'referred';

function describe(e: Entry): { title: string; body: string | null } {
  if (e.kind === 'note') return { title: 'Catatan internal', body: e.body };
  if (e.kind === 'risk') {
    const match = /^Risiko: ([a-z_]+)\. ?([\s\S]*)$/.exec(e.body ?? '');
    return { title: `Risiko ditetapkan: ${label(riskLevels, match?.[1])}`, body: match ? match[2] || null : e.body };
  }
  return { title: e.from_status ? `Status: ${label(caseStatuses, e.from_status)} → ${label(caseStatuses, e.to_status)}` : `Status: ${label(caseStatuses, e.to_status)}`, body: e.body };
}

// The history of one case for the staff assigned to it. Roles only, never names. Hidden if the database refuses.
export async function CaseTimeline({ caseId }: { caseId: string }) {
  const result = await call<Entry[]>(await authedClient(false), 'case_timeline', { p_case_id: caseId });
  if (!result.ok) return null;
  const entries = result.data.filter(shown);
  return (
    <section className={styles.box} aria-labelledby={`riwayat-${caseId}`}>
      <h2 id={`riwayat-${caseId}`}>Riwayat kasus</h2>
      <p className={styles.note}>Terlihat oleh petugas yang menangani kasus ini. Tidak terlihat oleh pelapor, kecuali bagian &quot;Pesan ke pelapor&quot;.</p>
      {entries.length === 0 ? <p className={styles.empty}>Belum ada riwayat.</p> : (
        <ol className={styles.list}>{entries.map((e, i) => {
          const { title, body } = describe(e);
          const tone = e.actor === 'school' ? styles.school : styles.other;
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
