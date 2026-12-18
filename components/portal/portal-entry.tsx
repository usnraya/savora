import Link from 'next/link';
import { Building2, KeyRound, Landmark, School, ShieldCheck } from 'lucide-react';
import { login, logout } from '@/app/login/actions';
import { Mark } from '@/components/landing/brand';
import { PasswordField } from '@/components/auth/password-field';
import auth from '@/components/auth/auth.module.css';
import styles from './portal.module.css';

const audiences = [
  { icon: School, title: 'Sekolah', text: 'Kelola akun siswa, kelas, dan laporan yang masuk ke sekolah.' },
  { icon: Landmark, title: 'Pemerintah daerah', text: 'Pantau kasus, program, dan data agregat di wilayah.' },
  { icon: Building2, title: 'Peninjau independen', text: 'Tangani laporan yang tidak boleh ditangani sekolah, lewat penugasan.' },
];

// SAVORA Portal entry: desktop-first sign-in for schools, government and independent reviewers.
// Showing this page grants nothing; roles come only from trusted assignments checked on the server.
export function PortalEntry({ message, notice, next = null, studentSignedIn = false }: { message: string | null; notice: string | null; next?: 'gabung-staf' | 'daftar-sekolah' | null; studentSignedIn?: boolean }) {
  return (
    <div className={styles.page}>
      <aside className={styles.brandPanel}>
        <div className={styles.brandTop}>
          <span className={styles.logo}><Mark size={32} /> savora <small>Portal</small></span>
          <p className={styles.panelLead}>Ruang kerja institusi untuk pencegahan, perlindungan, dan intervensi.</p>
        </div>
        <ul className={styles.audiences} aria-label="Pengguna Portal">
          {audiences.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <span className={styles.audIcon} aria-hidden="true"><Icon size={20} /></span>
              <span><strong>{title}</strong><small>{text}</small></span>
            </li>
          ))}
        </ul>
        <p className={styles.trust}><ShieldCheck size={18} aria-hidden="true" /> Akses hanya lewat penugasan yang sudah diverifikasi. Prototipe dengan data fiktif.</p>
      </aside>

      <main className={styles.formPanel}>
        <div className={styles.formBox}>
          <p className={styles.eyebrow}>SAVORA Portal</p>
          <h1 className={styles.title}>Masuk ke Portal</h1>
          <p className={styles.lede}>Untuk guru, staf sekolah, petugas pemerintah, dan peninjau. Pakai email dan kata sandi akun institusimu.</p>
          {message && <p className={auth.error} role="alert">{message}</p>}
          {notice && !message && <p className={auth.success} role="status">{notice}</p>}
          {studentSignedIn ? (
            <div className={auth.form}>
              <p className={auth.success} role="status">Perangkat ini sedang masuk dengan akun pelajar. Keluar dulu, lalu masuk dengan akun institusi.</p>
              <form action={logout}>
                <input type="hidden" name="ke" value="portal" />
                <button type="submit" className={auth.primary}>Keluar dari akun pelajar</button>
              </form>
              <Link href="/app" className={styles.backLink}>Kembali ke aplikasi pelajar</Link>
            </div>
          ) : (
          <form action={login} className={auth.form}>
            <input type="hidden" name="untuk" value="staf" />
            {next && <input type="hidden" name="lanjut" value={next} />}
            <div className={auth.field}>
              <label htmlFor="identifier">Email</label>
              <input className={auth.input} id="identifier" name="identifier" type="email" autoComplete="username" required
                maxLength={254} autoCapitalize="none" spellCheck={false} placeholder="nama@sekolah.sch.id" />
            </div>
            <PasswordField id="secret" name="secret" label="Kata sandi" iconOnly />
            <button type="submit" className={auth.primary}>Masuk</button>
          </form>
          )}

          <ul className={styles.actions} aria-label="Akses institusi lain">
            <li><Link href="/gabung-staf"><KeyRound size={18} aria-hidden="true" /> <span><strong>Punya kode staf?</strong><small>Gabung ke sekolah yang sudah terdaftar</small></span></Link></li>
            <li><Link href="/daftar-sekolah"><School size={18} aria-hidden="true" /> <span><strong>Daftarkan sekolah</strong><small>Ajukan sekolah baru untuk diverifikasi</small></span></Link></li>
          </ul>

          <nav className={styles.foot} aria-label="Info Portal">
            <Link href="/beranda">Situs SAVORA</Link>
            <Link href="/bantuan?dari=portal">Bantuan</Link>
            <Link href="/privasi">Privasi</Link>
            <Link href="/ketentuan">Ketentuan</Link>
          </nav>
        </div>
      </main>
    </div>
  );
}
