import { KeyRound } from 'lucide-react';
import { AppEntry, EntryRows, entryStyles as e } from '@/components/auth/app-entry';
import { GoogleMark } from '@/components/auth/google-mark';
import { SubmitButton } from '@/components/auth/submit-button';
import styles from '@/components/auth/auth.module.css';
import { readActivation } from '@/lib/auth/student-session';
import { citiesByProvince } from '@/lib/regions';
import { registerSma, registerSmp } from '@/app/daftar/actions';

const levels = {
  smp: { name: 'SMP', app: 'Connect', grades: ['7', '8', '9'], action: registerSmp },
  sma: { name: 'SMA', app: 'Rise', grades: ['10', '11', '12'], action: registerSma },
} as const;

const messages: Record<string, string> = {
  isian: 'Pilih kelas dan daerahmu dulu, ya.',
  identity_already_linked: 'Akun Google ini sudah terdaftar. Kembali dan pilih Masuk dengan Google.',
  email_unverified: 'Email akun Google ini belum terverifikasi oleh Google. Pakai akun Google lain.',
  invalid_city: 'Pilih daerahmu dari daftar.',
  'terlalu-sering': 'Terlalu banyak pendaftaran dari jaringan ini. Coba lagi satu jam lagi.',
  gagal: 'Layanan sedang bermasalah. Coba lagi sebentar lagi.',
};

export function CityField({ hint }: { hint: string }) {
  return (
    <div className={styles.field}>
      <label htmlFor="city">Tinggal di mana?</label>
      <select id="city" name="city" className={styles.input} required defaultValue="" aria-describedby="city-hint">
        <option value="" disabled>Pilih kota atau kabupaten</option>
        {citiesByProvince().map((group) => (
          <optgroup key={group.code} label={group.name}>
            {group.cities.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </optgroup>
        ))}
      </select>
      <p id="city-hint" className={styles.hint}>{hint}</p>
    </div>
  );
}

function GoogleButton({ level, label }: { level: 'smp' | 'sma'; label: string }) {
  return (
    <form action="/auth/google" method="post" className={styles.googleForm}>
      <input type="hidden" name="jenjang" value={level} />
      <button type="submit" className={styles.google}><GoogleMark /> {label}</button>
    </form>
  );
}

// SMP and SMA self sign-up: one short screen after Google. Grade and city only; no school code.
// Linking a school is offered on the next screen and can be skipped.
export async function SelfSignup({ level, galat }: { level: 'smp' | 'sma'; galat?: string }) {
  const l = levels[level];
  const activation = await readActivation();
  const message = galat === 'invalid_grade' ? `Pendaftaran mandiri ${l.name} hanya untuk kelas ${l.grades.join(', ')}.`
    : galat ? messages[galat] ?? messages.gagal : null;
  const back = `/masuk?jenjang=${level}`;

  if (!activation) {
    return (
      <AppEntry tone={level} back={back} backLabel="Kembali" app={l.app} kicker={`Jenjang ${l.name}`}
        title={`Daftar sebagai siswa ${l.name}`} lede="Cukup pakai akun Google-mu. Tanpa kode sekolah.">
        <div className={e.card}>
          {message && <p className={styles.error} role="alert">{message}</p>}
          <GoogleButton level={level} label="Lanjut dengan Google" />
          <p className={styles.googleHint}>Kata sandimu tetap milik Google; SAVORA tidak pernah melihatnya.</p>
        </div>
      </AppEntry>
    );
  }

  return (
    <AppEntry tone={level} back={back} backLabel="Kembali" app={l.app} kicker={`Jenjang ${l.name}`}
      title="Sedikit lagi!" lede="Pilih kelas dan daerahmu, lalu langsung mulai.">
      <div className={e.card}>
        {message && <p className={styles.error} role="alert">{message}</p>}
        <form action={l.action} className={styles.form}>
          <fieldset className={styles.pickGroup}>
            <legend>Kamu kelas berapa?</legend>
            <div className={styles.pickRow}>
              {l.grades.map((grade, i) => (
                <label key={grade} className={styles.pick}>
                  <input type="radio" name="grade" value={grade} required={i === 0} />
                  <span>Kelas {grade}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <CityField hint="Cukup daerahnya, bukan alamat. Dipakai untuk papan peringkat daerahmu dan tidak ditampilkan ke orang lain. Daerahmu belum ada? Pilih yang paling dekat." />
          <input type="hidden" name="setuju" value="on" />
          <SubmitButton pending="Menyiapkan akunmu…">Mulai</SubmitButton>
          <p className={styles.consent}>
            Masuk sebagai <strong>{activation.email ?? 'akun Google tanpa email'}</strong>. Dengan menekan Mulai, kamu
            setuju memakai akun Google milikmu sendiri. Ini prototipe: jangan tulis nama asli, alamat, atau cerita nyata.
          </p>
        </form>
        <div className={styles.stack}><GoogleButton level={level} label="Ganti akun Google" /></div>
      </div>
      <EntryRows label="Pilihan lain" rows={[
        { href: '/aktivasi/google', icon: <KeyRound size={20} />, title: 'Akunmu sudah dibuat sekolah?', note: 'Pakai kode aktivasi dari sekolah' },
      ]} />
    </AppEntry>
  );
}
