import Link from 'next/link';
import type { SupabaseClient } from '@supabase/supabase-js';
import { CalendarHeart, CheckCircle2, Circle, ClipboardList, HeartHandshake, Lock, School, Trophy } from 'lucide-react';
import { askBk, cancelBk, toggleTask } from '@/app/sekolahku/actions';
import { call } from '@/lib/protection/rpc';
import { bkPlaces, bkStatus, bkTimes, bkTopics, dateLabel, dateTimeLabel, dueLabel, type BkStatus, type BkTopic } from '@/lib/school/features';
import { StudentFlash, StudentTitle } from './student-ui';
import styles from './app.module.css';

type Hub = {
  linked: boolean; school?: string; class?: string;
  programs?: { id: string; title: string; body: string; starts_on: string; ends_on: string | null }[];
  tasks?: { id: string; title: string; body: string; due_on: string; done: boolean }[];
  bk?: { available: boolean; requests: { id: string; topic: BkTopic; preferred: keyof typeof bkTimes; status: BkStatus; scheduled_at: string | null; place: keyof typeof bkPlaces | null; created_at: string }[] };
};
type Level = 'sd' | 'smp' | 'sma';

// "Sekolahku": school programs, teacher tasks and BK for students linked to a school (migration 33).
// Without a school the page explains what linking opens; Lapor and Bantuan never depend on it.
export async function SchoolHub({ client, level, pesan }: { client: SupabaseClient; level: Level; pesan?: string }) {
  const page = `/${level}/app/sekolah`;
  const home = `/${level}/app`;
  const result = await call<Hub>(client, 'my_school_hub');
  const hub = result.ok ? result.data : null;

  if (!hub) {
    return (<><StudentTitle title="Sekolahku" back={home} /><p className={styles.studentEmpty}>Sekolahku belum bisa dibuka sekarang. Coba lagi sebentar, ya.</p></>);
  }
  if (!hub.linked) {
    return (
      <>
        <StudentTitle title="Sekolahku" back={home} subtitle="Terbuka setelah akunmu terhubung ke sekolah." />
        <section className={styles.hubLocked} aria-labelledby="terkunci">
          <span className={styles.hubLockIcon} aria-hidden="true"><Lock size={26} /></span>
          <h2 id="terkunci">Hubungkan sekolahmu dulu</h2>
          <p>Minta kode atau QR ke wali kelas, lalu hubungkan. {level === 'sd' ? 'Kerjakan bersama orang tua, ya.' : 'Cuma sekali.'}</p>
          <ul className={styles.hubPerks}>
            <li><Trophy size={18} aria-hidden="true" /> Peringkat sekolah</li>
            <li><CalendarHeart size={18} aria-hidden="true" /> Program sekolah</li>
            <li><ClipboardList size={18} aria-hidden="true" /> Tugas dari guru</li>
            <li><HeartHandshake size={18} aria-hidden="true" /> Layanan BK</li>
          </ul>
          <Link href="/hubungkan-sekolah?dari=profil" className={styles.studentButton}>Hubungkan sekolah</Link>
        </section>
        <p className={styles.studentNotice}>Lapor dan Bantuan tetap bisa kamu pakai kapan saja, tanpa sekolah.</p>
      </>
    );
  }

  const tasks = hub.tasks ?? [];
  const programs = hub.programs ?? [];
  const requests = hub.bk?.requests ?? [];
  const open = requests.find((r) => r.status === 'menunggu' || r.status === 'dijadwalkan');
  const past = requests.filter((r) => r !== open).slice(0, 3);
  const topics = (Object.keys(bkTopics) as BkTopic[]).filter((t) => level !== 'sd' || t !== 'masa_depan');

  return (
    <>
      <StudentTitle title="Sekolahku" back={home} subtitle={`${hub.school}${hub.class ? ` · Kelas ${hub.class}` : ''}`} />
      <StudentFlash code={pesan} />

      <section className={styles.studentSection} aria-labelledby="tugas">
        <h2 id="tugas"><ClipboardList size={18} aria-hidden="true" className={styles.hubHeadIcon} /> Tugas dari guru</h2>
        {tasks.length === 0 ? <p className={styles.studentEmpty}>Belum ada tugas. Asyik!</p> : (
          <ul className={styles.studentList}>
            {tasks.map((t) => (
              <li key={t.id} className={`${styles.hubTask} ${t.done ? styles.hubDone : ''}`}>
                <div>
                  <strong>{t.title}</strong>
                  {t.body && <p>{t.body}</p>}
                  <small>{dueLabel(t.due_on)}</small>
                </div>
                <form action={toggleTask}>
                  <input type="hidden" name="halaman" value={page} />
                  <input type="hidden" name="tugas" value={t.id} />
                  <input type="hidden" name="selesai" value={t.done ? 'tidak' : 'ya'} />
                  <button type="submit" className={t.done ? styles.studentButtonQuiet : styles.studentButton} aria-label={t.done ? `Batalkan tanda selesai: ${t.title}` : `Tandai selesai: ${t.title}`}>
                    {t.done ? <><CheckCircle2 size={18} aria-hidden="true" /> Selesai</> : <><Circle size={18} aria-hidden="true" /> Tandai selesai</>}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={styles.studentSection} aria-labelledby="program">
        <h2 id="program"><CalendarHeart size={18} aria-hidden="true" className={styles.hubHeadIcon} /> Program sekolah</h2>
        {programs.length === 0 ? <p className={styles.studentEmpty}>Belum ada program dari sekolah.</p> : (
          <ul className={styles.studentList}>
            {programs.map((p) => (
              <li key={p.id} className={styles.studentCard} style={{ marginTop: 0 }}>
                <h3>{p.title}</h3>
                <small>{dateLabel(p.starts_on)}{p.ends_on && p.ends_on !== p.starts_on ? ` sampai ${dateLabel(p.ends_on)}` : ''}</small>
                {p.body && <p>{p.body}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={styles.studentSection} aria-labelledby="bk">
        <h2 id="bk"><HeartHandshake size={18} aria-hidden="true" className={styles.hubHeadIcon} /> Layanan BK</h2>
        <p className={styles.hubUrgent}>Bukan untuk keadaan darurat. Kalau kamu dalam bahaya atau disakiti, pakai <Link href={`${home}/lapor`}>Lapor</Link> atau <Link href={`${home}/bantuan`}>Bantuan</Link>, dan minta tolong orang dewasa terdekat sekarang.</p>
        {!hub.bk?.available ? (
          <p className={styles.studentEmpty}><School size={16} aria-hidden="true" /> Sekolahmu belum punya guru BK di SAVORA.</p>
        ) : open ? (
          <div className={styles.studentCard}>
            <h3>{bkStatus[open.status]}</h3>
            <p>Topik: {bkTopics[open.topic]} · Waktu yang kamu pilih: {bkTimes[open.preferred]}</p>
            {open.status === 'dijadwalkan' && open.scheduled_at && open.place && (
              <p className={styles.hubWhen}><strong>{dateTimeLabel(open.scheduled_at)}</strong> · {bkPlaces[open.place]}</p>
            )}
            {open.status === 'menunggu' && <p><small>Guru BK akan memilih waktu dan tempat. Jadwalnya muncul di sini.</small></p>}
            <form action={cancelBk}>
              <input type="hidden" name="halaman" value={page} />
              <input type="hidden" name="permintaan" value={open.id} />
              <button type="submit" className={styles.studentButtonQuiet}>Batalkan permintaan</button>
            </form>
          </div>
        ) : (
          <form action={askBk} className={styles.studentCard}>
            <input type="hidden" name="halaman" value={page} />
            <fieldset className={styles.hubChoices}>
              <legend>Mau bicara tentang apa?</legend>
              {topics.map((t, i) => (
                <label key={t}><input type="radio" name="topik" value={t} required={i === 0} /> <span>{bkTopics[t]}</span></label>
              ))}
            </fieldset>
            <fieldset className={styles.hubChoices}>
              <legend>Kapan?</legend>
              {(Object.keys(bkTimes) as (keyof typeof bkTimes)[]).map((t, i) => (
                <label key={t}><input type="radio" name="waktu" value={t} required={i === 0} /> <span>{bkTimes[t]}</span></label>
              ))}
            </fieldset>
            <p><small>Cukup pilih saja, tidak perlu menulis cerita. Hanya guru BK sekolahmu yang melihat permintaan ini.</small></p>
            <button type="submit" className={styles.studentButton}>Minta waktu dengan guru BK</button>
          </form>
        )}
        {past.length > 0 && (
          <ul className={styles.hubPast} aria-label="Permintaan sebelumnya">
            {past.map((r) => <li key={r.id}>{bkTopics[r.topic]} · {bkStatus[r.status]}</li>)}
          </ul>
        )}
      </section>
    </>
  );
}
