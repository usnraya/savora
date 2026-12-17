import Link from 'next/link';
import { Badge, Empty, Frame, Notice } from '@/components/protection/frame';
import styles from '@/components/protection/protection.module.css';
import { studyTopics } from '@/lib/learning/study-content';
import { formatDate, label } from '@/lib/protection/labels';
import { authedClient, call, guard, problem } from '@/lib/protection/rpc';
import { decidePost, decideReply } from './actions';

export const dynamic = 'force-dynamic';
type Item = { kind: 'post' | 'reply'; item_id: string; post_id: string; topic: string | null; body: string; status: string; created_at: string };

export default async function StudyModeration({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const { pesan } = await searchParams;
  const result = await call<Item[]>(await authedClient(false, "/portal"), 'study_moderation_queue');
  const loaded = guard(result);
  const queue = loaded ?? [];
  return (
    <Frame eyebrow="MODERASI STUDY CIRCLE" title="Antrean pertanyaan dan jawaban" wide flash={pesan} links={[{ href: '/moderasi', text: 'Safe Space' }]}
      intro="Tinjau sebelum terbit. Penulis tidak ditampilkan di layar ini.">
      <Notice safety>Tolak atau minta perbaikan bila ada nama, sekolah, kontak, tuduhan, atau tanda bahaya. Prototipe ini tidak memiliki proses penanganan tanda bahaya yang nyata. <Link href="/moderasi">Kembali ke moderasi Safe Space</Link>.</Notice>
      {queue.length === 0 ? <div style={{ marginTop: 24 }}><Empty>{loaded === null ? problem(result.ok ? 'gagal' : result.reason) : 'Tidak ada item yang menunggu.'}</Empty></div> : (
        <ul className={styles.stack} style={{ listStyle: 'none', padding: 0 }}>{queue.map((item) => (
          <li key={`${item.kind}-${item.item_id}`} className={styles.card}>
            <div className={styles.row}><h2>{item.kind === 'post' ? 'Pertanyaan' : 'Jawaban'}{item.topic ? ` · ${label(studyTopics, item.topic)}` : ''}</h2><Badge>Menunggu tinjauan</Badge></div>
            <p className={styles.meta}>Masuk {formatDate(item.created_at)}</p>
            <p className={styles.body}>{item.body}</p>
            {item.kind === 'post' ? (
              <form action={decidePost} className={styles.form}><input type="hidden" name="id" value={item.item_id} />
                <label htmlFor={`m-${item.item_id}`}>Pesan untuk penulis (wajib bila meminta perbaikan)</label><textarea id={`m-${item.item_id}`} name="message" className={styles.textarea} maxLength={500} rows={2} />
                <div className={styles.actions}><button className={styles.btn} name="decision" value="publish">Terbitkan</button><button className={styles.btnQuiet} name="decision" value="request_revision">Minta perbaikan</button><button className={styles.btnQuiet} name="decision" value="reject">Tolak</button></div></form>
            ) : (
              <form action={decideReply} className={styles.actions} style={{ marginTop: 12 }}><input type="hidden" name="id" value={item.item_id} /><button className={styles.btn} name="decision" value="approve">Setujui</button><button className={styles.btnQuiet} name="decision" value="reject">Tolak</button></form>
            )}
          </li>))}</ul>
      )}
    </Frame>
  );
}
