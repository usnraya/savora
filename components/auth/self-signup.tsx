import Link from 'next/link';
import { GoogleMark } from '@/components/auth/google-mark';
import { LevelGradePicker } from '@/components/auth/level-grade-picker';
import { Onboard, onboardStyles as o } from '@/components/auth/onboard';
import { SignupForm } from '@/components/auth/signup-form';
import { readActivation } from '@/lib/auth/student-session';
import { gradesFor, levelNames, type Level } from '@/lib/auth/levels';
import { cityOptions } from '@/lib/regions';
import { registerSelf } from '@/app/daftar/actions';

const messages: Record<string, string> = {
  isian: 'Tinggal pilih kota atau kabupatenmu, ya.',
  identity_already_linked: 'Akun Google ini sudah punya akun SAVORA. Yuk, langsung masuk aja.',
  email_unverified: 'Email akun Google ini belum diverifikasi Google. Coba pakai akun Google lain, ya.',
  invalid_city: 'Pilih kota atau kabupaten dari daftar yang muncul, ya.',
  invalid_grade: 'Kelasnya belum pas dengan jenjangnya. Coba pilih lagi, ya.',
  'terlalu-sering': 'Lagi banyak pendaftaran dari jaringan ini. Coba lagi sekitar satu jam lagi, ya.',
  gagal: 'Ada yang tersendat di sistem kami. Coba lagi sebentar, ya.',
};

function GoogleButton({ label }: { label: string }) {
  return (
    <form action="/auth/google" method="post">
      <button type="submit" className={o.google}><GoogleMark /> {label}</button>
    </form>
  );
}

// Sign-up for every level: Google first, then level and grade (step 1), city (step 2), done (step 3).
// No school code. Linking a school stays optional and can happen later.
export async function SelfSignup({ level, grade, change, galat }: { level: Level | null; grade: string | null; change?: boolean; galat?: string }) {
  const activation = await readActivation();
  const message = galat ? messages[galat] ?? messages.gagal : null;
  const validGrade = level && grade && gradesFor[level].includes(grade) ? grade : null;

  if (!activation) {
    return (
      <Onboard back="/app" center>
        <h1 className={o.title}>Yuk, bikin akunmu</h1>
        <p className={o.lede}>Satu akun untuk SD, SMP, dan SMA. Cukup pakai akun Google, tanpa kode sekolah.</p>
        {message && <p className={o.alert} role="alert">{message}</p>}
        <div className={o.actions}>
          <GoogleButton label="Lanjut pakai Google" />
          <p className={o.demo}>Sandimu tetap milik Google. SAVORA tidak pernah melihatnya.</p>
        </div>
        <nav className={o.quiet} aria-label="Cara daftar lain">
          <Link href="/daftar/sd">Belum punya akun Google? Daftar bareng orang tua</Link>
          <Link href="/aktivasi">Akunmu sudah dibuat sekolah?</Link>
        </nav>
        <p className={o.foot}>Sudah punya akun? <Link href="/masuk" className={o.link}>Masuk</Link></p>
      </Onboard>
    );
  }

  if (!level || !validGrade || change) {
    return (
      <Onboard back="/app" step={1}>
        <h1 className={o.title}>Sekarang kelas berapa?</h1>
        <p className={o.lede}>Biar materi dan soalnya pas banget sama kamu.</p>
        {message && <p className={o.alert} role="alert">{message}</p>}
        <LevelGradePicker action="/daftar" method="get" gradeName="kelas" initialLevel={level} initialGrade={validGrade} submit="Lanjut" />
      </Onboard>
    );
  }

  return (
    <Onboard back={`/daftar?ubah=1&jenjang=${level}&kelas=${validGrade}`} backLabel="Ganti jenjang atau kelas" step={2}>
      <h1 className={o.title}>Kamu tinggal di mana?</h1>
      <p className={o.lede}>Satu langkah lagi, lalu kamu siap mulai.</p>
      {message && <p className={o.alert} role="alert">{message}</p>}
      <dl className={o.summary}>
        <div><dt>Jenjang dan kelas</dt><dd>{levelNames[level]} · Kelas {validGrade} <Link href={`/daftar?ubah=1&jenjang=${level}&kelas=${validGrade}`} className={o.link}>Ubah</Link></dd></div>
      </dl>
      <div className={o.form}>
        <SignupForm action={registerSelf} cities={cityOptions()} grades={gradesFor[level]} fixedGrade={validGrade}
          hidden={{ setuju: 'on', jenjang: level }} submit="Lanjut" pending="Lagi menyiapkan akunmu…"
          footnote={<>Masuk sebagai <strong>{activation.email ?? 'akun Google tanpa email'}</strong>. Dengan menekan Lanjut, kamu setuju memakai akun Google milikmu sendiri. Ini prototipe, jadi jangan tulis nama asli, alamat, atau cerita nyata, ya.</>} />
      </div>
      <nav className={o.quiet} aria-label="Pilihan lain">
        <form action="/auth/google" method="post"><button type="submit" className={o.linkButton}>Ganti akun Google</button></form>
        <Link href="/aktivasi/google">Akunmu sudah dibuat sekolah?</Link>
      </nav>
    </Onboard>
  );
}
