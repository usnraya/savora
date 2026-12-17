import type { StudentType } from '@/components/student-app/student-shell';
import { chooseSupport, writeStory, reviseStory } from '@/app/murid-actions';
import Link from 'next/link';
import { ChevronRight, EyeOff, Feather, HeartHandshake, MessageCircleHeart, ShieldAlert, ShieldCheck, Users } from 'lucide-react';
import { StudentFlash, StudentTitle } from '@/components/student-app/student-ui';
import styles from '@/components/student-app/teen.module.css';
import { formatDate, label, storyCategories, storyStatuses, supports } from '@/lib/protection/labels';
import { authedClient, call, guard } from '@/lib/protection/rpc';
import { markSeen } from '@/lib/student/inbox-server';

type Published = { id: string; alias: string; category: string; body: string; published_at: string };
type Mine = { id: string; category: string; status: string; revision_message: string | null; created_at: string };
type Support = { story_id: string; support_key: string };
type Tab = 'teman' | 'tulis' | 'ceritaku';

const supportIcons: Record<string, React.ReactNode> = {
  aku_mendukungmu: <HeartHandshake size={16} aria-hidden="true" />,
  terima_kasih_sudah_bercerita: <MessageCircleHeart size={16} aria-hidden="true" />,
  kamu_tidak_sendiri: <Users size={16} aria-hidden="true" />,
};

// Short labels for the buttons; the full wording is what the author sees.
const supportShort: Record<string, string> = { aku_mendukungmu: 'Mendukungmu', terima_kasih_sudah_bercerita: 'Makasih sudah cerita', kamu_tidak_sendiri: 'Kamu tak sendiri' };

const statusTone: Record<string, string> = { pending_review: 's_wait', published: 's_ok', needs_revision: 's_fix', rejected: 's_no' };

// Support buttons. The one already sent is highlighted; sending another replaces it (one per story).
export function SupportButtons({ type, storyId, sent, from }: { type: StudentType; storyId: string; sent: string | undefined; from: 'daftar' | 'cerita' }) {
  return (
    <div className={styles.supports} role="group" aria-label="Kirim dukungan">
      {Object.entries(supports).map(([key, text]) => (
        <form key={key} action={chooseSupport}>
          <input type="hidden" name="dari" value={type} />
          <input type="hidden" name="id" value={storyId} />
          <input type="hidden" name="support" value={key} />
          <input type="hidden" name="kembali" value={from} />
          <button type="submit" className={`${styles.support} ${sent === key ? styles.supportOn : ''}`} aria-pressed={sent === key} aria-label={`Kirim dukungan: ${text}`} title={text}>{supportIcons[key]} {supportShort[key] ?? text}{sent === key ? ' · terkirim' : ''}</button>
        </form>
      ))}
    </div>
  );
}

// Sent and received supports come from migration 28; before it exists both lists are simply empty.
export async function loadSupports(supabase: Awaited<ReturnType<typeof authedClient>>) {
  const [sentResult, receivedResult] = await Promise.all([call<Support[]>(supabase, 'my_story_supports'), call<Support[]>(supabase, 'my_received_supports')]);
  const sent = new Map((sentResult.ok ? sentResult.data ?? [] : []).map((s) => [s.story_id, s.support_key]));
  const received = new Map<string, string[]>();
  for (const s of receivedResult.ok ? receivedResult.data ?? [] : []) received.set(s.story_id, [...(received.get(s.story_id) ?? []), s.support_key]);
  return { sent, received };
}

export async function SafeSpaceView({ type, searchParams }: { type: StudentType; searchParams: Promise<{ pesan?: string; topik?: string; tab?: string }> }) {
  const base = `/${type}/app`;
  const sp = await searchParams;
  const tab: Tab = sp.tab === 'tulis' || sp.tab === 'ceritaku' ? sp.tab : sp.pesan === 'cerita-terkirim' ? 'ceritaku' : 'teman';
  const topic = sp.topik && Object.hasOwn(storyCategories, sp.topik) ? sp.topik : null;
  const supabase = await authedClient(false);
  await markSeen(supabase, 'safe_space');
  const [published, mine, { sent, received }] = await Promise.all([
    call<Published[]>(supabase, 'list_published_stories').then(guard),
    call<Mine[]>(supabase, 'my_stories').then(guard),
    loadSupports(supabase),
  ]);
  const visible = (published ?? []).filter((story) => !topic || story.category === topic);
  const tabLink = (t: Tab) => `${base}/safe-space${t === 'teman' ? '' : `?tab=${t}`}`;

  return (
    <>
      <StudentTitle title="Safe Space" subtitle="Cerita tanpa nama, dijaga moderator manusia." />
      <nav className={styles.seg} aria-label="Bagian Safe Space">
        <Link href={tabLink('teman')} aria-current={tab === 'teman' ? 'page' : undefined}>Cerita teman</Link>
        <Link href={tabLink('tulis')} aria-current={tab === 'tulis' ? 'page' : undefined}><Feather size={15} aria-hidden="true" /> Tulis</Link>
        <Link href={tabLink('ceritaku')} aria-current={tab === 'ceritaku' ? 'page' : undefined}>Ceritaku</Link>
      </nav>
      <StudentFlash code={sp.pesan} />

      {tab === 'teman' && (
        <section className={styles.section} aria-label="Cerita teman">
          <nav aria-label="Topik cerita" className={styles.chips}>
            <Link href={`${base}/safe-space`} aria-current={!topic ? 'page' : undefined}>Semua</Link>
            {Object.entries(storyCategories).map(([key, text]) => <Link key={key} href={`${base}/safe-space?topik=${key}`} aria-current={topic === key ? 'page' : undefined}>{text}</Link>)}
          </nav>
          {published === null ? <p className={styles.empty}>Cerita belum dapat dimuat. Coba lagi sebentar lagi.</p> : visible.length === 0 ? (
            <div className={styles.empty}><Feather size={26} aria-hidden="true" />Belum ada cerita di topik ini.<Link href={tabLink('tulis')} className={styles.ghost}>Jadi yang pertama bercerita</Link></div>
          ) : (
            <ul className={styles.list}>{visible.map((story) => (
              <li key={story.id} className={styles.post}>
                <div className={styles.postHead}>
                  <span className={styles.avatar} aria-hidden="true"><EyeOff size={16} /></span>
                  <div><strong>{story.alias}</strong><small>{formatDate(story.published_at)}</small></div>
                  <span className={styles.topic}>{label(storyCategories, story.category)}</span>
                </div>
                <p className={`${styles.postBody} ${styles.clamp}`}>{story.body}</p>
                <div className={styles.postFoot}>
                  <SupportButtons type={type} storyId={story.id} sent={sent.get(story.id)} from="daftar" />
                  <Link href={`${base}/safe-space/${story.id}`}>Baca dan tanggapi <ChevronRight size={16} aria-hidden="true" /></Link>
                </div>
              </li>))}</ul>
          )}
          <p className={styles.safety}><ShieldAlert size={18} aria-hidden="true" /><span>Sedang tidak aman? Jangan tunggu cerita terbit. <Link href={`${base}/lapor`}>Lapor kejadian</Link> sekarang, atau cari orang dewasa yang kamu percaya.</span></p>
        </section>
      )}

      {tab === 'tulis' && (
        <section className={styles.compose} aria-labelledby="tulis">
          <h2 id="tulis">Tulis ceritamu</h2>
          <p>Ceritamu tampil dengan nama samaran setelah dibaca moderator. Teman bisa mengirim dukungan dan tanggapan yang juga dibaca moderator.</p>
          <form action={writeStory} className={styles.form}>
            <input type="hidden" name="dari" value={type} />
            <label htmlFor="category">Tentang apa?</label>
            <select id="category" name="category" required defaultValue=""><option value="" disabled>Pilih topik</option>{Object.entries(storyCategories).map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select>
            <label htmlFor="body">Ceritamu</label>
            <textarea id="body" name="body" required maxLength={3000} placeholder="Ceritakan apa yang kamu rasakan atau alami. Tidak harus panjang." />
            <ul className={styles.tips}>
              <li>Jangan tulis nama, sekolah, kontak, atau ciri orang lain.</li>
              <li>Nama samaran bukan jaminan anonimitas mutlak; isi cerita bisa membuat seseorang dikenali.</li>
              <li>Butuh bantuan sekarang? Pakai <Link href={`${base}/lapor`} style={{ textDecoration: 'underline' }}>Lapor kejadian</Link>, bukan Safe Space.</li>
            </ul>
            <button type="submit" className={styles.go}>Kirim ke moderator</button>
          </form>
        </section>
      )}

      {tab === 'ceritaku' && (
        <section className={styles.section} aria-labelledby="saya">
          <h2 id="saya">Ceritaku</h2>
          {mine === null ? <p className={styles.empty}>Ceritamu belum dapat dimuat.</p> : mine.length === 0 ? (
            <div className={styles.empty}><Feather size={26} aria-hidden="true" />Kamu belum menulis cerita.<Link href={tabLink('tulis')} className={styles.ghost}>Tulis cerita</Link></div>
          ) : (
            <ul className={styles.list}>{mine.map((story) => {
              const got = received.get(story.id) ?? [];
              return (
                <li key={story.id} className={styles.post}>
                  <div className={styles.postHead}>
                    <span className={styles.avatar} aria-hidden="true"><ShieldCheck size={16} /></span>
                    <div><strong>{label(storyCategories, story.category)}</strong><small>Dikirim {formatDate(story.created_at)}</small></div>
                    <span className={`${styles.status} ${styles[statusTone[story.status] ?? 's_no']}`}>{label(storyStatuses, story.status)}</span>
                  </div>
                  {story.status === 'published' && (
                    got.length > 0
                      ? <p className={styles.received}>Teman-teman mengirim dukungan: {got.map((key) => label(supports, key)).join(' · ')}.</p>
                      : <p className={styles.postBody} style={{ color: '#52647a', fontSize: 13 }}>Ceritamu sudah terbit. Dukungan dari teman akan muncul di sini.</p>
                  )}
                  {story.status === 'published' && <div className={styles.postFoot}><Link href={`${base}/safe-space/${story.id}`}>Lihat tanggapan <ChevronRight size={16} aria-hidden="true" /></Link></div>}
                  {story.status === 'needs_revision' && (
                    <form action={reviseStory} className={styles.form}>
                      <p className={styles.received} style={{ background: '#fff7e6', color: '#6b4200' }}><strong>Pesan moderator:</strong> {story.revision_message}</p>
                      <input type="hidden" name="dari" value={type} /><input type="hidden" name="id" value={story.id} />
                      <label htmlFor={`rev-${story.id}`}>Perbaiki ceritamu</label>
                      <textarea id={`rev-${story.id}`} name="body" required maxLength={3000} />
                      <button type="submit" className={styles.go}>Kirim ulang</button>
                    </form>
                  )}
                </li>
              );
            })}</ul>
          )}
        </section>
      )}
    </>
  );
}
