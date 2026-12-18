import type { StudentType } from '@/components/student-app/student-shell';
import { chooseSupport, writeStory, reviseStory } from '@/app/murid-actions';
import Link from 'next/link';
import {
  BookOpen, ChevronRight, CircleCheck, CircleX, Clock3, EyeOff, HeartHandshake, HeartOff, LayoutGrid, LifeBuoy,
  MessageCircle, MessageCircleHeart, NotebookPen, PenLine, PencilLine, School, Send, ShieldAlert, ShieldCheck,
  ShieldX, Smartphone, Sparkles, UserX, Users,
} from 'lucide-react';
import { StudentFlash } from '@/components/student-app/student-ui';
import styles from '@/components/student-app/teen.module.css';
import Image from 'next/image';
import { formatDate, label, storyCategories, storyStatuses, supports } from '@/lib/protection/labels';
import { authedClient, call, guard } from '@/lib/protection/rpc';
import { markSeen } from '@/lib/student/inbox-server';

type Published = { id: string; alias: string; category: string; body: string; published_at: string };
type Mine = { id: string; category: string; status: string; revision_message: string | null; created_at: string };
type Support = { story_id: string; support_key: string };
type Tab = 'teman' | 'tulis' | 'ceritaku';
type Icon = typeof Users;

// Every topic has its own icon and colour so stories are easy to scan.
const topics: Record<string, { icon: Icon; tone: string }> = {
  pertemanan: { icon: Users, tone: 't_blue' },
  bullying: { icon: ShieldX, tone: 't_red' },
  cyberbullying: { icon: Smartphone, tone: 't_orange' },
  kehidupan_sekolah: { icon: School, tone: 't_green' },
  tekanan_akademik: { icon: BookOpen, tone: 't_purple' },
  dukungan: { icon: HeartHandshake, tone: 't_pink' },
  cerita_positif: { icon: Sparkles, tone: 't_yellow' },
};

export function TopicIcon({ topic, size = 18 }: { topic: string; size?: number }) {
  const Icon = topics[topic]?.icon ?? MessageCircle;
  return <Icon size={size} aria-hidden="true" />;
}

// Round badge with the topic icon, used as the "avatar" of an anonymous story.
export function TopicBadge({ topic }: { topic: string }) {
  return <span className={`${styles.ssBadge} ${styles[topics[topic]?.tone ?? 't_blue']}`} aria-hidden="true"><TopicIcon topic={topic} /></span>;
}

export function TopicChip({ topic }: { topic: string }) {
  return <span className={`${styles.ssTopic} ${styles[topics[topic]?.tone ?? 't_blue']}`}><TopicIcon topic={topic} size={13} /> {label(storyCategories, topic)}</span>;
}

const supportIcons: Record<string, React.ReactNode> = {
  aku_mendukungmu: <HeartHandshake size={16} aria-hidden="true" />,
  terima_kasih_sudah_bercerita: <MessageCircleHeart size={16} aria-hidden="true" />,
  kamu_tidak_sendiri: <Users size={16} aria-hidden="true" />,
};

// Short labels for the buttons; the full wording is what the author sees.
const supportShort: Record<string, string> = { aku_mendukungmu: 'Mendukungmu', terima_kasih_sudah_bercerita: 'Makasih sudah cerita', kamu_tidak_sendiri: 'Kamu tak sendiri' };

const statusInfo: Record<string, { tone: string; icon: Icon }> = {
  pending_review: { tone: 's_wait', icon: Clock3 },
  pending: { tone: 's_wait', icon: Clock3 },
  approved: { tone: 's_wait', icon: Clock3 },
  published: { tone: 's_ok', icon: CircleCheck },
  needs_revision: { tone: 's_fix', icon: PencilLine },
  rejected: { tone: 's_no', icon: CircleX },
};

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

// "Sedang tidak aman?" card: Safe Space is not an emergency channel.
export function SafetyCard({ base }: { base: string }) {
  return (
    <aside className={styles.ssSafety} aria-labelledby="tidak-aman">
      <span className={styles.ssSafetyIcon} aria-hidden="true"><ShieldAlert size={22} /></span>
      <div>
        <h2 id="tidak-aman">Sedang tidak aman?</h2>
        <p>Jangan tunggu cerita terbit. Laporkan sekarang atau cari orang dewasa yang kamu percaya.</p>
        <div className={styles.ssSafetyActions}>
          <Link href={`${base}/lapor`}><ShieldAlert size={16} aria-hidden="true" /> Lapor kejadian</Link>
          <Link href={`${base}/bantuan`}><LifeBuoy size={16} aria-hidden="true" /> Cari bantuan</Link>
        </div>
      </div>
    </aside>
  );
}

const reviewSteps = ['Terkirim', 'Dibaca moderator', 'Terbit'];
function reviewStage(status: string) {
  if (status === 'published') return 3;
  if (status === 'approved') return 2;
  return 1;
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
      <section className={styles.ssHero} aria-labelledby="judul-safe-space">
        <span className={styles.ssHeroIcon} aria-hidden="true"><HeartHandshake size={28} /></span>
        <h1 id="judul-safe-space">Safe Space</h1>
        <p>Tempat bercerita dan saling menguatkan. Semua cerita dan tanggapan dibaca moderator sebelum terbit.</p>
        <ul className={styles.ssTrust}>
          <li><EyeOff size={15} aria-hidden="true" /> Nama samaran</li>
          <li><ShieldCheck size={15} aria-hidden="true" /> Dibaca moderator</li>
          <li><HeartOff size={15} aria-hidden="true" /> Tanpa suka dan pengikut</li>
        </ul>
        <span className={styles.ssHeroArt} aria-hidden="true">
          <Image src={`/maskot/${type}-putra.webp`} alt="" width={200} height={320} sizes="120px" />
          <Image src={`/maskot/${type}-putri.webp`} alt="" width={200} height={320} sizes="120px" />
        </span>
      </section>

      <nav className={`${styles.seg} ${styles.ssSeg}`} aria-label="Bagian Safe Space">
        <Link href={tabLink('teman')} aria-current={tab === 'teman' ? 'page' : undefined}><Users size={16} aria-hidden="true" /> Cerita teman</Link>
        <Link href={tabLink('tulis')} aria-current={tab === 'tulis' ? 'page' : undefined}><PenLine size={16} aria-hidden="true" /> Tulis</Link>
        <Link href={tabLink('ceritaku')} aria-current={tab === 'ceritaku' ? 'page' : undefined}><NotebookPen size={16} aria-hidden="true" /> Ceritaku</Link>
      </nav>
      <StudentFlash code={sp.pesan} />

      {tab === 'teman' && (
        <section className={styles.section} aria-labelledby="cerita-teman">
          <div className={styles.ssHead}>
            <h2 id="cerita-teman">Cerita teman</h2>
            <small>{topic ? label(storyCategories, topic) : 'Semua topik'}</small>
          </div>
          <nav aria-label="Topik cerita" className={`${styles.chips} ${styles.ssChips}`}>
            <Link href={`${base}/safe-space`} aria-current={!topic ? 'page' : undefined}><LayoutGrid size={14} aria-hidden="true" /> Semua</Link>
            {Object.entries(storyCategories).map(([key, text]) => <Link key={key} href={`${base}/safe-space?topik=${key}`} aria-current={topic === key ? 'page' : undefined}><TopicIcon topic={key} size={14} /> {text}</Link>)}
          </nav>
          {published === null ? <p className={styles.empty}>Cerita belum dapat dimuat. Coba lagi sebentar lagi.</p> : visible.length === 0 ? (
            <div className={styles.empty}><span className={styles.ssEmptyIcon} aria-hidden="true"><PenLine size={24} /></span><strong>Belum ada cerita di topik ini</strong>Ceritamu bisa membantu teman yang merasakan hal yang sama.<Link href={tabLink('tulis')} className={styles.ghost}><PenLine size={16} aria-hidden="true" /> Jadi yang pertama bercerita</Link></div>
          ) : (
            <ul className={styles.ssList}>{visible.map((story) => (
              <li key={story.id} className={styles.ssCard}>
                <div className={styles.ssCardHead}>
                  <TopicBadge topic={story.category} />
                  <div><strong>{story.alias}</strong><small>Nama samaran · {formatDate(story.published_at)}</small></div>
                </div>
                <TopicChip topic={story.category} />
                <p className={`${styles.ssBody} ${styles.clamp}`}>{story.body}</p>
                <div className={styles.ssFoot}>
                  <SupportButtons type={type} storyId={story.id} sent={sent.get(story.id)} from="daftar" />
                  <Link href={`${base}/safe-space/${story.id}`} className={styles.ssRead}><MessageCircle size={16} aria-hidden="true" /> Baca dan tanggapi <ChevronRight size={16} aria-hidden="true" /></Link>
                </div>
              </li>))}</ul>
          )}
          <SafetyCard base={base} />
        </section>
      )}

      {tab === 'tulis' && (
        <section className={styles.compose} aria-labelledby="tulis">
          <div className={styles.ssComposeHead}>
            <span className={styles.ssHeadIcon} aria-hidden="true"><PenLine size={20} /></span>
            <div>
              <h2 id="tulis">Tulis ceritamu</h2>
              <p>Ceritamu tampil dengan nama samaran setelah dibaca moderator.</p>
            </div>
          </div>
          <ol className={styles.ssFlow} aria-label="Setelah kamu mengirim">
            <li><span aria-hidden="true"><Send size={15} /></span>Kamu kirim</li>
            <li><span aria-hidden="true"><ShieldCheck size={15} /></span>Moderator membaca</li>
            <li><span aria-hidden="true"><EyeOff size={15} /></span>Terbit dengan nama samaran</li>
          </ol>
          <form action={writeStory} className={styles.form}>
            <input type="hidden" name="dari" value={type} />
            <label htmlFor="category">Tentang apa?</label>
            <select id="category" name="category" required defaultValue=""><option value="" disabled>Pilih topik</option>{Object.entries(storyCategories).map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select>
            <label htmlFor="body">Ceritamu</label>
            <textarea id="body" name="body" required maxLength={3000} placeholder="Ceritakan apa yang kamu rasakan atau alami. Tidak harus panjang." aria-describedby="aturan-cerita" />
            <ul className={styles.ssRules} id="aturan-cerita">
              <li><span aria-hidden="true"><UserX size={16} /></span><div><strong>Jaga identitas</strong>Jangan tulis nama, sekolah, kontak, atau ciri orang lain.</div></li>
              <li><span aria-hidden="true"><EyeOff size={16} /></span><div><strong>Tetap hati-hati</strong>Nama samaran bukan jaminan anonimitas mutlak; isi cerita bisa membuat seseorang dikenali.</div></li>
              <li className={styles.ssRuleWarn}><span aria-hidden="true"><ShieldAlert size={16} /></span><div><strong>Butuh bantuan sekarang?</strong>Pakai <Link href={`${base}/lapor`}>Lapor kejadian</Link>, bukan Safe Space.</div></li>
            </ul>
            <button type="submit" className={styles.go}><Send size={16} aria-hidden="true" /> Kirim ke moderator</button>
          </form>
        </section>
      )}

      {tab === 'ceritaku' && (
        <section className={styles.section} aria-labelledby="saya">
          <div className={styles.ssHead}>
            <h2 id="saya">Ceritaku</h2>
            <small>Hanya kamu yang melihat daftar ini</small>
          </div>
          {mine === null ? <p className={styles.empty}>Ceritamu belum dapat dimuat.</p> : mine.length === 0 ? (
            <div className={styles.empty}><span className={styles.ssEmptyIcon} aria-hidden="true"><NotebookPen size={24} /></span><strong>Kamu belum menulis cerita</strong>Tulis kapan pun kamu siap. Tidak harus panjang.<Link href={tabLink('tulis')} className={styles.ghost}><PenLine size={16} aria-hidden="true" /> Tulis cerita</Link></div>
          ) : (
            <ul className={styles.ssList}>{mine.map((story) => {
              const got = received.get(story.id) ?? [];
              const info = statusInfo[story.status] ?? { tone: 's_no', icon: Clock3 };
              const StatusIcon = info.icon;
              const tracked = ['pending', 'pending_review', 'approved', 'published'].includes(story.status);
              const stage = reviewStage(story.status);
              return (
                <li key={story.id} className={styles.ssCard}>
                  <div className={styles.ssCardHead}>
                    <TopicBadge topic={story.category} />
                    <div><strong>{label(storyCategories, story.category)}</strong><small>Dikirim {formatDate(story.created_at)}</small></div>
                  </div>
                  <span className={`${styles.status} ${styles[info.tone]} ${styles.ssStatus}`}><StatusIcon size={13} aria-hidden="true" /> {label(storyStatuses, story.status)}</span>
                  {tracked && (
                    <ol className={styles.ssTrack} aria-label="Tahap cerita">
                      {reviewSteps.map((step, i) => {
                        const done = i < stage;
                        const now = !done && i === stage;
                        return (
                          <li key={step} className={done ? styles.ssTrackDone : now ? styles.ssTrackNow : undefined} aria-current={now ? 'step' : undefined}>
                            <span aria-hidden="true">{done ? <CircleCheck size={14} /> : now ? <Clock3 size={14} /> : i + 1}</span>{step}
                            <span className={styles.sr}>{done ? ' (selesai)' : now ? ' (sedang berjalan)' : ' (belum)'}</span>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                  {story.status === 'published' && (
                    got.length > 0
                      ? <p className={styles.received}><HeartHandshake size={16} aria-hidden="true" /> <span>Teman-teman mengirim dukungan: {got.map((key) => label(supports, key)).join(' · ')}.</span></p>
                      : <p className={styles.ssMuted}>Ceritamu sudah terbit. Dukungan dari teman akan muncul di sini.</p>
                  )}
                  {story.status === 'published' && <div className={styles.ssFoot}><Link href={`${base}/safe-space/${story.id}`} className={styles.ssRead}><MessageCircle size={16} aria-hidden="true" /> Lihat tanggapan <ChevronRight size={16} aria-hidden="true" /></Link></div>}
                  {story.status === 'rejected' && <p className={styles.ssMuted}>Cerita ini tidak dapat diterbitkan. Kamu tetap boleh menulis cerita baru, atau memakai Lapor kejadian bila butuh bantuan.</p>}
                  {story.status === 'needs_revision' && (
                    <form action={reviseStory} className={styles.form}>
                      <p className={styles.ssRevision}><PencilLine size={16} aria-hidden="true" /><span><strong>Pesan moderator:</strong> {story.revision_message}</span></p>
                      <input type="hidden" name="dari" value={type} /><input type="hidden" name="id" value={story.id} />
                      <label htmlFor={`rev-${story.id}`}>Perbaiki ceritamu</label>
                      <textarea id={`rev-${story.id}`} name="body" required maxLength={3000} />
                      <button type="submit" className={styles.go}><Send size={16} aria-hidden="true" /> Kirim ulang</button>
                    </form>
                  )}
                </li>
              );
            })}</ul>
          )}
          <SafetyCard base={base} />
        </section>
      )}
    </>
  );
}
