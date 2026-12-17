import type { StudentType } from '@/components/student-app/student-shell';
import { writePost, revisePost } from '@/app/murid-actions';
import Link from 'next/link';
import { Award, CheckCircle2, ChevronRight, HandHelping, HelpCircle, Lock, MessageCircleQuestion, Search, Smile } from 'lucide-react';
import { KindForm } from '@/components/student-app/kind-form';
import { StudentFlash, StudentTitle } from '@/components/student-app/student-ui';
import styles from '@/components/student-app/teen.module.css';
import { studyStatuses, studyTopics } from '@/lib/learning/study-content';
import { formatDate, label } from '@/lib/protection/labels';
import { authedClient, call, guard } from '@/lib/protection/rpc';
import { markSeen } from '@/lib/student/inbox-server';
import { topicTone } from '@/components/student-app/lesson-meta';

type Post = { id: string; alias: string; topic: string; body: string; published_at: string; answered?: boolean; has_best?: boolean };
type Mine = { id: string; topic: string; status: string; revision_message: string | null; created_at: string };
type Tab = 'tanya-jawab' | 'tanya' | 'punyaku';

const statusTone: Record<string, string> = { pending_review: 's_wait', published: 's_ok', needs_revision: 's_fix', rejected: 's_no' };
const initials = (alias: string) => alias.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase();

export async function StudyView({ type, searchParams }: { type: StudentType; searchParams: Promise<{ pesan?: string; topik?: string; tab?: string; q?: string }> }) {
  const base = `/${type}/app`;
  const sp = await searchParams;
  const tab: Tab = sp.tab === 'tanya' || sp.tab === 'punyaku' ? sp.tab : sp.pesan === 'pertanyaan-terkirim' ? 'punyaku' : 'tanya-jawab';
  const topic = sp.topik && Object.hasOwn(studyTopics, sp.topik) ? sp.topik : null;
  const query = typeof sp.q === 'string' ? sp.q.trim().slice(0, 60) : '';
  const supabase = await authedClient(false);
  await markSeen(supabase, 'komunitas');
  const [posts, mine] = await Promise.all([
    call<Post[]>(supabase, 'list_study_posts', query ? { p_topic: topic, p_query: query } : { p_topic: topic }).then(guard),
    call<Mine[]>(supabase, 'my_study_posts').then(guard),
  ]);
  const listLink = (t: string | null) => { const q = new URLSearchParams(); if (t) q.set('topik', t); if (query) q.set('q', query); const v = q.toString(); return `${base}/komunitas${v ? `?${v}` : ''}`; };
  const tabLink = (t: Tab) => `${base}/komunitas${t === 'tanya-jawab' ? '' : `?tab=${t}`}`;

  return (
    <>
      <StudentTitle title="Study Circle" back={base.startsWith('/sma') ? base : undefined} subtitle="Tanya PR atau materi, bantu teman menjawab." />
      <ul className={styles.rules} aria-label="Aturan main">
        <li><Smile size={20} aria-hidden="true" />Sopan dan tanpa ejekan</li>
        <li><Lock size={20} aria-hidden="true" />Tanpa data pribadi atau kontak</li>
        <li><HandHelping size={20} aria-hidden="true" />Jelaskan caranya, bukan cuma jawaban</li>
      </ul>
      <nav className={styles.seg} aria-label="Bagian Study Circle">
        <Link href={tabLink('tanya-jawab')} aria-current={tab === 'tanya-jawab' ? 'page' : undefined}>Tanya jawab</Link>
        <Link href={tabLink('tanya')} aria-current={tab === 'tanya' ? 'page' : undefined}><MessageCircleQuestion size={15} aria-hidden="true" /> Tanya</Link>
        <Link href={tabLink('punyaku')} aria-current={tab === 'punyaku' ? 'page' : undefined}>Punyaku</Link>
      </nav>
      <StudentFlash code={sp.pesan} />

      {tab === 'tanya-jawab' && (
        <section className={styles.section} aria-label="Pertanyaan teman">
          <form role="search" action={`${base}/komunitas`} className={styles.search}>
            {topic && <input type="hidden" name="topik" value={topic} />}
            <label htmlFor="cari" className={styles.srOnly}>Cari pertanyaan</label>
            <Search size={18} aria-hidden="true" />
            <input id="cari" name="q" type="search" defaultValue={query} maxLength={60} placeholder="Cari pertanyaan…" enterKeyHint="search" />
            <button type="submit">Cari</button>
          </form>
          <nav aria-label="Topik belajar" className={styles.chips}>
            <Link href={listLink(null)} aria-current={!topic ? 'page' : undefined}>Semua</Link>
            {Object.entries(studyTopics).map(([key, text]) => <Link key={key} href={listLink(key)} aria-current={topic === key ? 'page' : undefined}>{text}</Link>)}
          </nav>
          {query && <p className={styles.searchNote} role="status">Hasil untuk &ldquo;{query}&rdquo;{posts ? ` · ${posts.length} pertanyaan` : ''} <Link href={topic ? `${base}/komunitas?topik=${topic}` : `${base}/komunitas`}>Hapus pencarian</Link></p>}
          {posts === null ? <p className={styles.empty}>Study Circle belum bisa dibuka sekarang. Coba lagi sebentar, ya.</p> : posts.length === 0 ? (
            <div className={styles.empty}><HelpCircle size={26} aria-hidden="true" />{query ? 'Belum ada pertanyaan yang cocok. Coba kata lain, atau tanyakan sendiri.' : 'Belum ada pertanyaan di topik ini.'}<Link href={tabLink('tanya')} className={styles.ghost}>{query ? 'Ajukan pertanyaan' : 'Ajukan pertanyaan pertama'}</Link></div>
          ) : (
            <ul className={styles.list}>{posts.map((post) => (
              <li key={post.id} className={styles.post}>
                <div className={styles.postHead}>
                  <span className={styles.avatar} aria-hidden="true">{initials(post.alias)}</span>
                  <div><strong>{post.alias}</strong><small>{formatDate(post.published_at)}</small></div>
                  <span className={`${styles.topic} ${topicTone(type, post.topic)}`}>{label(studyTopics, post.topic)}</span>
                </div>
                <p className={`${styles.postBody} ${styles.clamp}`}>{post.body}</p>
                <div className={styles.postFoot}>
                  {post.has_best ? <span className={`${styles.status} ${styles.s_best}`}><Award size={12} aria-hidden="true" /> Ada jawaban terbaik</span>
                    : post.answered ? <span className={`${styles.status} ${styles.s_ok}`}><CheckCircle2 size={12} aria-hidden="true" /> Sudah dijawab</span>
                    : post.answered === false ? <span className={`${styles.status} ${styles.s_wait}`}>Belum dijawab</span> : <span />}
                  <Link href={`${base}/komunitas/${post.id}`}>{post.answered === false ? 'Bantu jawab' : 'Lihat jawaban'} <ChevronRight size={16} aria-hidden="true" /></Link>
                </div>
              </li>))}</ul>
          )}
        </section>
      )}

      {tab === 'tanya' && (
        <section className={styles.compose} aria-labelledby="tanya">
          <h2 id="tanya">Ajukan pertanyaan</h2>
          <p>Pertanyaanmu tampil dengan nama samaran setelah dibaca moderator, lalu teman-teman bisa menjawab.</p>
          <KindForm action={writePost} className={styles.form}>
            <input type="hidden" name="dari" value={type} />
            <label htmlFor="topic">Mata pelajaran</label>
            <select id="topic" name="topic" required defaultValue=""><option value="" disabled>Pilih mata pelajaran</option>{Object.entries(studyTopics).map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select>
            <label htmlFor="body">Pertanyaanmu</label>
            <textarea id="body" name="body" required maxLength={2000} placeholder="Contoh: Kenapa 2x + 3 = 11 jawabannya x = 4? Aku bingung di langkah kedua." />
            <ul className={styles.tips}>
              <li>Tulis bagian yang membuatmu bingung, supaya teman tahu harus menjelaskan apa.</li>
              <li>Jangan tulis nama, sekolah, nomor HP, atau akun media sosial.</li>
            </ul>
            <button type="submit" className={styles.go}>Kirim ke moderator</button>
          </KindForm>
        </section>
      )}

      {tab === 'punyaku' && (
        <section className={styles.section} aria-labelledby="punyaku">
          <h2 id="punyaku">Pertanyaanku</h2>
          {mine === null ? <p className={styles.empty}>Status belum dapat dimuat.</p> : mine.length === 0 ? (
            <div className={styles.empty}><HelpCircle size={26} aria-hidden="true" />Kamu belum bertanya.<Link href={tabLink('tanya')} className={styles.ghost}>Ajukan pertanyaan</Link></div>
          ) : (
            <ul className={styles.list}>{mine.map((post) => (
              <li key={post.id} className={styles.post}>
                <div className={styles.postHead}>
                  <span className={styles.avatar} aria-hidden="true"><HelpCircle size={16} /></span>
                  <div><strong>{label(studyTopics, post.topic)}</strong><small>Dikirim {formatDate(post.created_at)}</small></div>
                  <span className={`${styles.status} ${styles[statusTone[post.status] ?? 's_no']}`}>{label(studyStatuses, post.status)}</span>
                </div>
                {post.status === 'published' && <div className={styles.postFoot}><Link href={`${base}/komunitas/${post.id}`}>Lihat jawaban <ChevronRight size={16} aria-hidden="true" /></Link></div>}
                {post.status === 'needs_revision' && (
                  <KindForm action={revisePost} className={styles.form}>
                    <p className={styles.received} style={{ background: '#fff7e6', color: '#6b4200' }}><strong>Pesan moderator:</strong> {post.revision_message}</p>
                    <input type="hidden" name="dari" value={type} /><input type="hidden" name="id" value={post.id} />
                    <label htmlFor={`rev-${post.id}`}>Perbaiki pertanyaanmu</label>
                    <textarea id={`rev-${post.id}`} name="body" required maxLength={2000} />
                    <button type="submit" className={styles.go}>Kirim ulang</button>
                  </KindForm>
                )}
              </li>))}</ul>
          )}
        </section>
      )}
    </>
  );
}
