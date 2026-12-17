import Link from 'next/link';
import { Heart, HeartHandshake, KeyRound, LifeBuoy, LockKeyhole, ScanLine, Smartphone, UserRound, UserPlus } from 'lucide-react';
import { apps, type AppId } from '@/lib/landing/apps';
import { login } from '@/app/login/actions';
import { AppEntry, EntryRows, entryStyles as e } from './app-entry';
import { HelpSheet } from './help-sheet';
import { GoogleMark } from './google-mark';
import { PasswordField } from './password-field';
import styles from './auth.module.css';

export const errors: Record<string, string> = {
  masuk: 'Belum berhasil masuk. Periksa nama pengguna dan PIN atau kata sandimu, lalu coba lagi. Kalau masih gagal, minta bantuan gurumu.',
  'coba-nanti': 'Terlalu banyak percobaan masuk. Tunggu sekitar 15 menit, lalu coba lagi. Kalau lupa, pilih Lupa akses.',
  keluar: 'Belum berhasil keluar. Tutup browser ini lalu coba lagi.',
  'google-belum-aktif': 'Masuk dengan Google belum aktif di prototipe ini. Gunakan nama pengguna dan kata sandi.',
  'google-batal': 'Pemilihan akun Google dibatalkan. Kamu bisa mencoba lagi kapan saja.',
  'google-gagal': 'Koneksi ke Google belum berhasil. Coba lagi sebentar lagi.',
  'sesi-habis': 'Kamu sudah lama tidak aktif, jadi otomatis keluar. Masuk lagi, ya.',
  'akun-nonaktif': 'Akun ini sedang tidak aktif. Hubungi wali kelas atau admin sekolahmu.',
  terkunci: 'Terlalu banyak PIN yang salah. Tunggu 15 menit atau minta bantuan gurumu.',
  'sesi-kelas': 'Waktu pakai komputer kelas sudah habis, jadi kamu otomatis keluar. Minta izin gurumu lagi kalau perlu.',
  perangkat: 'PIN-mu benar, tapi HP atau laptop ini belum didaftarkan. Minta orang tua mendaftarkannya lewat Aktifkan akun → HP baru.',
  'masuk-ulang': 'Akun Google-mu sudah terhubung. Silakan masuk lagi dengan Google.',
};

export const infos: Record<string, string> = {
  perangkat: 'HP atau laptop ini sudah terdaftar. Sekarang masuk pakai nama pengguna dan PIN.',
  aktif: 'Akunmu sudah aktif. Silakan masuk.',
  pulih: 'Akunmu sudah bisa dipakai lagi, dan kamu otomatis keluar di HP atau laptop lain. Silakan masuk.',
};

// Sign-in for one school level inside the student App. The generic form is gone: /masuk without a
// level sends students back to the App start screen to choose one.
export function LoginScreen({ error, next, info, level }: { error?: string; next?: string | null; info?: string; level: AppId }) {
  const code = error && Object.hasOwn(errors, error) ? error : error ? 'masuk' : null;
  // Name the secret this level actually uses: PIN for SD, password for SMP and SMA.
  const message = code === 'masuk' ? (level === 'sd' ? 'Belum berhasil masuk. Periksa nama pengguna dan PIN-mu, lalu coba lagi. Kalau masih gagal, minta bantuan orang tua atau gurumu.' : 'Belum berhasil masuk. Periksa nama pengguna dan kata sandimu, lalu coba lagi. Kalau masih gagal, pilih Lupa akses.') : code ? errors[code] : null;
  const notice = !message && info ? infos[info] ?? null : null;
  return <LevelLogin level={level} message={message} notice={notice} next={next ?? null} />;
}

const copy: Record<AppId, { lede: string; google?: { label: string; hint: string }; secret: string; secretHint: string; activate: { href: string; title: string; note: string }; tip: string }> = {
  sd: {
    lede: 'Pakai nama pengguna dan PIN, atau pindai kartu siswamu.',
    secret: 'PIN', secretHint: 'PIN berisi 6 angka yang kamu buat.',
    activate: { href: '/aktivasi/sd', title: 'Punya kode dari guru?', note: 'Aktifkan akun yang dibuat sekolah' },
    tip: 'Jangan beri tahu PIN-mu ke siapa pun, termasuk teman. Kalau lupa, minta bantuan orang tua atau gurumu.',
  },
  smp: {
    lede: 'Masuk atau daftar sendiri dengan Google.',
    google: { label: 'Masuk atau daftar dengan Google', hint: 'Belum punya akun? Pakai Google untuk daftar sendiri, tanpa kode sekolah.' },
    secret: 'Kata sandi', secretHint: 'Kalau akunmu dibuat sekolah dengan nama pengguna.',
    activate: { href: '/aktivasi?jenjang=smp', title: 'Punya kode dari sekolah?', note: 'Aktifkan akun yang dibuat sekolah' },
    tip: 'Pakai akun Google milikmu sendiri. SAVORA tidak pernah melihat kata sandi Google-mu.',
  },
  sma: {
    lede: 'Masuk atau daftar sendiri dengan Google.',
    google: { label: 'Masuk atau daftar dengan Google', hint: 'Belum punya akun? Pakai Google untuk daftar sendiri, tanpa kode sekolah.' },
    secret: 'Kata sandi', secretHint: 'Kalau akunmu dibuat sekolah dengan nama pengguna.',
    activate: { href: '/aktivasi?jenjang=sma', title: 'Punya kode dari sekolah?', note: 'Aktifkan akun yang dibuat sekolah' },
    tip: 'Pakai komputer bersama? Tekan Keluar setelah selesai supaya akunmu tetap aman.',
  },
};

// Sign-in for one school level: only the methods that fit it. The server still decides access.
function LevelLogin({ level, message, notice, next }: { level: AppId; message: string | null; notice: string | null; next: string | null }) {
  const app = apps[level];
  const c = copy[level];
  const form = (
    <form action={login} className={styles.form}>
      {next && <input type="hidden" name="next" value={next} />}
      <input type="hidden" name="jenjang" value={level} />
      <div className={styles.field}>
        <label htmlFor="identifier">Nama pengguna</label>
        <div className={styles.withIcon}>
          <UserRound size={18} aria-hidden="true" className={styles.fieldIcon} />
          <input className={styles.input} id="identifier" name="identifier" autoComplete="username" required
            maxLength={254} autoCapitalize="none" spellCheck={false} placeholder="Contoh: awan274" />
        </div>
      </div>
      <PasswordField id="secret" name="secret" label={c.secret} iconOnly lockIcon placeholder={level === 'sd' ? '••••••' : '••••••••'} hint={c.secretHint} />
      <button type="submit" className={`${styles.primary} ${styles.raisedButton}`}>Masuk</button>
    </form>
  );
  return (
    <AppEntry tone={level} raised footerHelp={false} back="/app" app={app.name.replace('SAVORA ', '')}
      kicker={`Jenjang ${app.level}`} title={`Masuk ${app.name}`} lede={c.lede}>
      {message && <p className={styles.error} role="alert">{message}</p>}
      {notice && <p className={styles.success} role="status">{notice}</p>}

      <div className={`${e.split} ${message || notice ? '' : e.raisedSplit}`}>
        <section className={`${e.card} ${e.loginCard}`} aria-label="Cara masuk">
          {c.google ? (
            <>
              <form action="/auth/google" method="post" className={styles.googleForm}>
                <input type="hidden" name="jenjang" value={level} />
                <button type="submit" className={styles.google}><GoogleMark /> {c.google.label}</button>
              </form>
              <p className={styles.googleHint}>{c.google.hint}</p>
              <p className={`${styles.divider} ${styles.quietDivider}`}><span>atau dengan nama pengguna</span></p>
              {form}
            </>
          ) : (
            <>
              {form}
              <Link href="/masuk/kartu" className={`${styles.secondary} ${styles.whiteButton}`}><ScanLine size={18} aria-hidden="true" /> Pindai kartu siswa</Link>
              <p className={`${styles.divider} ${styles.quietDivider}`}><span>belum punya akun?</span></p>
              <Link href="/daftar/sd" className={`${styles.secondary} ${styles.greyButton}`}><UserPlus size={18} aria-hidden="true" /> Daftar bersama orang tua</Link>
            </>
          )}
        </section>
        <HelpSheet title="Butuh bantuan?">
          <EntryRows grouped label="Bantuan masuk" rows={[
            { href: c.activate.href, icon: <KeyRound size={20} />, title: c.activate.title, note: c.activate.note },
            ...(level === 'sd' ? [
              { href: '/aktivasi/perangkat', icon: <Smartphone size={20} />, title: 'Pakai HP baru?', note: 'Pakai kode perangkat dari sekolah' },
              { href: '/wali', icon: <Heart size={20} />, title: 'Untuk orang tua', note: 'Akun didaftarkan orang tua: HP baru atau lupa PIN' },
            ] : []),
            { href: `/pulihkan?jenjang=${level}`, icon: <LifeBuoy size={20} />, title: 'Lupa akses?', note: 'Lupa nama pengguna, PIN, atau kata sandi' },
            // Safety help stays reachable before signing in.
            { href: '/bantuan?dari=app', icon: <HeartHandshake size={20} />, title: 'Merasa tidak aman?', note: 'Buka Bantuan, tanpa perlu masuk' },
          ]} />
          <p className={e.tipBox}><span aria-hidden="true"><LockKeyhole size={18} /></span>{c.tip}</p>
        </HelpSheet>
      </div>
    </AppEntry>
  );
}
