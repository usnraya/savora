import Link from 'next/link';
import { BookOpen, ShieldCheck, Sprout, UserRound } from 'lucide-react';
import { login } from '@/app/login/actions';
import { Asha } from '@/components/landing/art';
import { GoogleMark } from './google-mark';
import { Onboard, onboardStyles as o } from './onboard';
import { PasswordField } from './password-field';

export const errors: Record<string, string> = {
  masuk: 'Nama pengguna atau sandinya belum cocok. Coba cek lagi pelan-pelan, ya.',
  'coba-nanti': 'Sudah banyak percobaan masuk. Istirahat sebentar, lalu coba lagi sekitar 15 menit lagi. Kalau lupa, pilih Lupa sandi.',
  keluar: 'Belum berhasil keluar. Tutup browser ini, lalu coba lagi, ya.',
  'google-belum-aktif': 'Masuk pakai Google belum bisa di prototipe ini. Pakai nama pengguna dan sandi dulu, ya.',
  'google-batal': 'Tidak apa-apa, pilihan akun Google dibatalkan. Coba lagi kapan pun kamu siap.',
  'google-gagal': 'Sambungan ke Google sedang tersendat. Coba lagi sebentar, ya.',
  'sesi-habis': 'Kamu sudah lama tidak aktif, jadi kami keluarkan dulu supaya akunmu aman. Yuk, masuk lagi.',
  'akun-nonaktif': 'Akun ini sedang tidak aktif. Coba bicara dengan wali kelas atau admin sekolahmu, ya.',
  terkunci: 'PIN-nya beberapa kali belum cocok, jadi kami kunci sebentar supaya aman. Coba lagi 15 menit lagi, atau minta bantuan orang tua atau gurumu.',
  'sesi-kelas': 'Waktu pakai komputer kelas sudah habis. Kalau masih perlu, minta izin gurumu lagi, ya.',
  perangkat: 'PIN-mu sudah benar, tapi HP atau laptop ini belum terdaftar. Minta orang tua mendaftarkannya lewat Untuk orang tua.',
  'masuk-ulang': 'Akun Google-mu sudah tersambung. Masuk lagi pakai Google, ya.',
};

export const infos: Record<string, string> = {
  perangkat: 'HP atau laptop ini sudah terdaftar. Sekarang masuk pakai nama pengguna dan PIN, ya.',
  aktif: 'Akunmu sudah aktif. Yuk, masuk!',
  pulih: 'Akunmu sudah bisa dipakai lagi. Supaya aman, kamu juga keluar dari HP atau laptop lain. Yuk, masuk lagi.',
  keluar: 'Kamu sudah keluar. Sampai ketemu lagi!',
};

function pick(error?: string, info?: string) {
  const code = error && Object.hasOwn(errors, error) ? error : error ? 'masuk' : null;
  const message = code ? errors[code] : null;
  const notice = !message && info ? infos[info] ?? null : null;
  return { message, notice };
}

function WelcomeArt() {
  // 280 x 210: Asha and the books share one ground line; a soft halo sits behind Asha.
  return (
    <svg viewBox="0 0 280 210" className={o.welcomeArt} role="img" aria-label="Asha, maskot perisai SAVORA, menyapa di samping tumpukan buku">
      <circle cx="158" cy="106" r="86" fill="#eef4ff" />
      <circle cx="58" cy="44" r="5" fill="#d7e4fb" />
      <circle cx="250" cy="128" r="4" fill="#d7e4fb" />
      <path d="M248 34l3.5 7.5 8 1-6 5.5 1.6 8-7.1-4-7.1 4 1.6-8-6-5.5 8-1Z" fill="#b9d0f7" />
      <ellipse cx="140" cy="195" rx="112" ry="9" fill="#e4edfb" />
      <g>
        <rect x="30" y="176" width="80" height="17" rx="4.5" fill="#1e5be0" />
        <rect x="36" y="181" width="68" height="3" rx="1.5" fill="#fff" opacity=".55" />
        <rect x="40" y="159" width="66" height="17" rx="4.5" fill="#f5a623" />
        <rect x="46" y="164" width="54" height="3" rx="1.5" fill="#fff" opacity=".55" />
        <rect x="35" y="142" width="62" height="17" rx="4.5" fill="#3fb36b" />
        <rect x="41" y="147" width="50" height="3" rx="1.5" fill="#fff" opacity=".55" />
      </g>
      <path d="M48 104l5 10.5 11.5 1.5-8.5 8 2.2 11.4-10.2-5.6-10.2 5.6 2.2-11.4-8.5-8 11.5-1.5Z" fill="#FFC93C" />
      <g transform="translate(90 29) scale(.8)"><Asha pose="welcome" /></g>
    </svg>
  );
}

// First screen of the App for someone signed out: a warm hello, then sign in or make an account.
export function Welcome({ error, info }: { error?: string; info?: string }) {
  const { message, notice } = pick(error, info);
  return (
    <Onboard center>
      {/* Golden split: the hello takes 1.618 parts of the height, the actions 1 part. */}
      <section className={o.welcomeHero} aria-labelledby="sambutan">
        {message && <p className={o.alert} role="alert">{message}</p>}
        {notice && <p className={o.notice} role="status">{notice}</p>}
        <WelcomeArt />
        <h1 id="sambutan" className={o.welcomeTitle}>Selamat datang di SAVORA</h1>
        <p className={o.welcomeLede}>Teman belajar yang seru, ruang tumbuh yang aman.</p>
        <ul className={o.features} aria-label="Yang ada di SAVORA">
          <li><span className={o.featureIcon} aria-hidden="true"><BookOpen size={20} /></span>Belajar asyik</li>
          <li><span className={o.featureIcon} data-tone="green" aria-hidden="true"><Sprout size={20} /></span>Makin jago</li>
          <li><span className={o.featureIcon} data-tone="gold" aria-hidden="true"><ShieldCheck size={20} /></span>Aman terus</li>
        </ul>
      </section>
      <div className={o.welcomeActions}>
        <Link href="/masuk" className={o.primary}>Masuk sekarang</Link>
        <Link href="/daftar" className={o.secondary}>Bikin akun baru</Link>
        <Link href="/bantuan?dari=app" className={`${o.link} ${o.helpLink}`}>Ada yang bingung? Tanya di sini</Link>
        <p className={o.welcomeDemo}>Data contoh, bukan data nyata.</p>
      </div>
    </Onboard>
  );
}

// One sign-in for every level. After signing in the student lands on their level's home and can
// change level and grade there without signing in again. The server decides access.
export function LoginScreen({ error, next, info }: { error?: string; next?: string | null; info?: string }) {
  const { message, notice } = pick(error, info);
  return (
    <Onboard back="/app" center>
      <h1 className={o.title}>Senang ketemu lagi!</h1>
      <p className={o.lede}>Lanjutin progres belajarmu hari ini, yuk.</p>
      {message && <p className={o.alert} role="alert">{message}</p>}
      {notice && <p className={o.notice} role="status">{notice}</p>}

      <form action={login} className={o.form}>
        {next && <input type="hidden" name="next" value={next} />}
        <div>
          <label htmlFor="identifier" className={o.srOnly}>Nama pengguna</label>
          <div className={o.input}>
            <UserRound size={18} aria-hidden="true" />
            <input id="identifier" name="identifier" autoComplete="username" required maxLength={254}
              autoCapitalize="none" spellCheck={false} placeholder="Nama pengguna" />
          </div>
        </div>
        <PasswordField id="secret" name="secret" label="PIN atau kata sandi" hideLabel iconOnly lockIcon placeholder="PIN atau kata sandi" />
        <Link href="/pulihkan" className={`${o.link} ${o.forgot}`}>Lupa sandi?</Link>
        <button type="submit" className={o.primary}>Masuk</button>
      </form>
      <p className={o.divider}>atau</p>
      <form action="/auth/google" method="post">
        <button type="submit" className={o.google}><GoogleMark /> Lanjut pakai Google</button>
      </form>
      <nav className={o.quiet} aria-label="Cara masuk lain">
        <Link href="/masuk/kartu">Pakai kartu siswa</Link>
        <Link href="/aktivasi">Punya kode dari sekolah?</Link>
        <Link href="/wali">Untuk orang tua</Link>
        <Link href="/bantuan?dari=app">Merasa tidak aman?</Link>
      </nav>
      <p className={o.foot}>Belum punya akun? <Link href="/daftar" className={o.link}>Daftar yuk</Link></p>
    </Onboard>
  );
}
