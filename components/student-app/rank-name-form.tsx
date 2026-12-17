import { Award, Check, Lightbulb, Star } from 'lucide-react';
import { setRankName } from '@/app/rank/actions';
import { animalLabel, rankAnimals, type RankName } from '@/lib/learning/rank-names';
import { AnimalAvatar } from './animal-avatar';
import { NameInput } from './name-input';
import styles from './app.module.css';

// Students type their own rank name; the server checks it (format, digits, polite words, unique).
// `inline`: shown inside an opened "Ganti nama" row, so the heading is left out.
// `ranked`: SD and SMP show the name on the Rank board; SMA has no board, so the copy says where it is used instead.
export function RankNameForm({ name, rank, back, inline = false, ranked = true }: { name: RankName | null; rank: number | null; back: '/sd/app/profil' | '/smp/app/profil' | '/sma/app/profil'; inline?: boolean; ranked?: boolean }) {
  if (!name) return <p className={styles.notice} role="status">{ranked ? 'Nama di Rank belum dapat dimuat.' : 'Nama samaranmu belum dapat dimuat.'}</p>;
  return (
    <form action={setRankName} className={`${styles.nameForm} ${inline ? styles.nameFormInline : ''}`} aria-labelledby={inline ? undefined : 'nama-rank'} aria-label={inline ? (ranked ? 'Ganti nama dan hewan di Rank' : 'Ganti nama samaran dan hewan') : undefined}>
      <input type="hidden" name="back" value={back} />
      {!inline && <><p className={styles.nameKicker}>PROFIL &amp; RANK</p>
      <h2 id="nama-rank" className={styles.nameTitle}>Ganti nama di Rank</h2></>}
      <p className={styles.nameLead}>{ranked ? 'Nama dan hewan ini akan dilihat teman-temanmu di papan peringkat.' : 'Nama samaran dan hewan ini tampil di profilmu. Nama aslimu tidak ditampilkan.'}</p>

      <div className={styles.nameNow}>
        <span className={styles.nameAvatar}>
          <AnimalAvatar avatar={name.avatar} size={56} />
          <span className={styles.nameStar} aria-hidden="true"><Star size={11} fill="currentColor" /></span>
        </span>
        <span className={styles.nameNowText}><small>{ranked ? 'Nama kamu di papan peringkat' : 'Nama samaranmu'}</small><strong>{name.pseudonym}</strong></span>
        {rank !== null && <span className={styles.nameRank}><Award size={16} aria-hidden="true" /><span className={styles.sr}>Peringkat di kota: </span>#{rank}</span>}
      </div>

      <NameInput initial={name.chosen ? name.pseudonym : ''} />
      <p id="nama-tips" className={styles.nameTips}><Lightbulb size={16} aria-hidden="true" /><span><b>Tips:</b> 3–16 karakter. Hindari memakai nama lengkap, nama sekolah, nomor HP, atau media sosial.</span></p>

      <fieldset className={styles.animalPick}>
        <legend>Pilih hewanmu</legend>
        {rankAnimals.map((a) => (
          <label key={a}>
            <input type="radio" name="animal" value={a} defaultChecked={a === name.avatar} required />
            <span className={styles.animalCheck} aria-hidden="true"><Check size={12} strokeWidth={3} /></span>
            <AnimalAvatar avatar={a} size={44} />
            <span>{animalLabel(a)}</span>
          </label>
        ))}
      </fieldset>

      <div className={styles.nameActions}>
        <button type="reset" className={styles.nameCancel}>{inline ? 'Kembalikan' : 'Batal'}</button>
        <button type="submit" className={styles.nameSave}>Simpan Nama</button>
      </div>
    </form>
  );
}
