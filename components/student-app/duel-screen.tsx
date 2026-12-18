import Link from 'next/link';
import { Swords, Trophy } from 'lucide-react';
import { startDuel, submitDuel } from '@/app/rank/actions';
import { duelPaths, duelQuestion, duelTiers, type DuelLevel } from '@/lib/learning/duel';
import { AnimalAvatar, type Avatar } from './animal-avatar';
import styles from './app.module.css';

type Result = 'menang' | 'kalah' | 'seri' | 'menunggu' | 'batal';
export type DuelState = {
  level: DuelLevel; grade: number; points: number; tier: string; gain: number; loss: number;
  wins: number; losses: number; draws: number; limit: number; today: number;
  current: { id: string; questions: { quiz: string; i: number }[] } | null;
  history: { id: string; at: string; total: number; my_score: number; opp_score: number | null; delta: number | null; result: Result; opponent: { pseudonym: string; avatar: Avatar } | null }[];
};

const resultText: Record<Result, string> = { menang: 'Menang', kalah: 'Kalah', seri: 'Seri', menunggu: 'Menunggu lawan', batal: 'Batal (tidak dijawab)' };
const letters = ['A', 'B', 'C', 'D'];

// Daily "cerdas cermat" duel: the database matches players, keeps the answer keys and settles points.
export function DuelScreen({ state, rankHref }: { state: DuelState | null; rankHref: string }) {
  if (!state) return <p className={styles.notice} role="status">Tanding belum bisa dibuka sekarang. Coba lagi sebentar, ya.</p>;
  const back = duelPaths[state.level];
  const left = Math.max(state.limit - state.today, 0);
  const questions = state.current?.questions.map((q) => duelQuestion(state.level, q.quiz, q.i)) ?? [];
  const intros = [...new Map(questions.flatMap((q) => (q?.intro ? [[q.intro.title, q.intro] as const] : []))).values()];

  return (
    <div className={styles.rank}>
      <section className={styles.rankHero} aria-labelledby="poin-judul">
        <span className={styles.rankHeroNo}><small>Poin</small>{state.points}</span>
        <span className={styles.rankHeroBody}>
          <strong id="poin-judul"><Trophy size={22} aria-hidden="true" /> {state.tier}</strong>
          <span>{state.wins} menang · {state.losses} kalah · {state.draws} seri</span>
          <small>Di tier ini: menang +{state.gain}, kalah −{state.loss} poin</small>
        </span>
      </section>

      {state.current ? (
        <form action={submitDuel} className={`${styles.studentCard} ${styles.studentForm}`} id="soal" aria-labelledby="soal-judul">
          <h2 id="soal-judul">Jawab {questions.length} soal</h2>
          <p>Lawanmu menjawab soal yang sama. Skor lebih tinggi menang. Jawaban dinilai oleh server.</p>
          {intros.map((intro) => <details key={intro.title} open><summary><strong>{intro.title}</strong></summary><p className={styles.studentText}>{intro.text}</p></details>)}
          <input type="hidden" name="back" value={back} />
          <input type="hidden" name="duel" value={state.current.id} />
          {questions.map((q, n) => (
            <fieldset key={n}>
              <legend>{n + 1}. {q ? q.question : 'Soal tidak tersedia. Pilih jawaban mana saja.'}{q && <small> · {q.subject}</small>}</legend>
              {(q?.options ?? letters.slice(0, state.level === 'sd' ? 3 : 4)).map((option, o) => (
                <label key={o} className={styles.studentChoice}>
                  <input type="radio" name={`a${n}`} value={o} required /> <span><b>{letters[o]}.</b> {option}</span>
                </label>
              ))}
            </fieldset>
          ))}
          <button type="submit" className={styles.studentButton}>Kirim jawaban</button>
        </form>
      ) : (
        <section className={styles.studentCard} aria-labelledby="tantang-judul">
          <h2 id="tantang-judul">Tantang pemain lain</h2>
          <p>Kamu akan dipasangkan dengan pemain kelas {state.grade} lain. Kalian menjawab 5 soal yang sama.</p>
          <p><strong>Sisa tanding hari ini: {left} dari {state.limit}</strong></p>
          {left > 0 ? (
            <form action={startDuel}>
              <input type="hidden" name="back" value={back} />
              <button type="submit" className={styles.studentButton}><Swords size={18} aria-hidden="true" /> Tantang pemain</button>
            </form>
          ) : <p>Istirahat dulu, ya. Besok kamu bisa tanding lagi.</p>}
        </section>
      )}

      <section className={styles.studentCard} aria-labelledby="riwayat-judul">
        <h2 id="riwayat-judul">Riwayat tanding</h2>
        {state.history.length === 0 ? <p>Belum ada pertandingan. Tantang pemain untuk mulai.</p> : (
          <ul className={styles.duelHistory}>
            {state.history.map((h) => (
              <li key={h.id}>
                {h.opponent ? <AnimalAvatar avatar={h.opponent.avatar} size={34} /> : <span className={styles.duelDot} aria-hidden="true" />}
                <span>
                  <strong>{resultText[h.result]}</strong>
                  <small>
                    {h.opponent ? `vs ${h.opponent.pseudonym} · ` : ''}skormu {h.my_score ?? 0}/{h.total}{h.opp_score !== null ? `, lawan ${h.opp_score}/${h.total}` : ''}
                  </small>
                </span>
                {h.delta !== null && <b className={h.delta > 0 ? styles.duelUp : h.delta < 0 ? styles.duelDown : undefined}>{h.delta > 0 ? `+${h.delta}` : h.delta < 0 ? `−${-h.delta}` : '±0'}</b>}
              </li>
            ))}
          </ul>
        )}
        <p><Link href={rankHref}>Lihat papan peringkat</Link></p>
      </section>

      <section className={styles.studentCard} aria-labelledby="aturan-judul">
        <h2 id="aturan-judul">Aturan poin</h2>
        <p>Makin tinggi tier, makin kecil poin menang dan makin besar poin kalah. Seri tidak mengubah poin. Poin tidak pernah di bawah 0.</p>
        <table className={styles.duelTable}>
          <thead><tr><th scope="col">Tier</th><th scope="col">Poin</th><th scope="col">Menang</th><th scope="col">Kalah</th></tr></thead>
          <tbody>
            {duelTiers.map((t, k) => (
              <tr key={t.name} aria-current={t.name === state.tier ? 'true' : undefined}>
                <th scope="row">{t.name}</th><td>{t.min}{duelTiers[k + 1] ? `–${duelTiers[k + 1].min - 1}` : '+'}</td><td>+{t.gain}</td><td>−{t.loss}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p><small>Maksimal {state.limit} tanding per hari. Jawaban yang tidak dikirim dalam 24 jam setelah lawan bergabung dihitung 0. Tidak ada hadiah nyata.</small></p>
      </section>
    </div>
  );
}
