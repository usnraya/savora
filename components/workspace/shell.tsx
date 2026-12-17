import Link from "next/link";
import { Archive, Home, LayoutDashboard, LifeBuoy, LogOut, ShieldCheck } from "lucide-react";
import { logout } from "@/app/login/actions";
import { roles, type WorkspaceRole } from "./roles";
import styles from "./workspace.module.css";

export function WorkspaceShell({ role, children }: { role: WorkspaceRole; children?: React.ReactNode }) {
  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#konten">Lewati ke konten</a>
      <aside className={styles.sidebar}>
        <Link href="/portal" className={styles.brand}><span className={styles.brandIcon}><ShieldCheck size={22} aria-hidden="true" /></span><span>SAVORA<br />Portal</span></Link>
        <div className={styles.context}><span>RUANG AKUN</span><strong>{roles[role].audience}</strong></div>
        <nav aria-label="Navigasi ruang akun" className={styles.nav}>
          <Link href={`/${role}/dashboard`} className={styles.active} aria-current="page"><LayoutDashboard size={19} aria-hidden="true" /> Beranda akun</Link>
          {(role === "sekolah" || role === "pemerintah") && <Link href={`/${role}/kasus`}><Archive size={19} aria-hidden="true" /> Kasus</Link>}
          <Link href="/bantuan?dari=portal"><LifeBuoy size={19} aria-hidden="true" /> Bantuan</Link>
          <Link href="/beranda"><Home size={19} aria-hidden="true" /> Beranda situs</Link>
        </nav>
        <form action={logout} className={styles.logout}><button type="submit"><LogOut size={19} aria-hidden="true" /> Keluar</button></form>
      </aside>
      <div className={styles.body}>
        <header className={styles.header}><span>Ruang akun <span aria-hidden="true">/</span> <strong>{roles[role].label}</strong></span><span className={styles.badge}>Prototipe</span></header>
        <main id="konten" tabIndex={-1} className={styles.main}>{children}</main>
        <footer className={styles.footer}>SAVORA (A Safer Generation) · Prototipe pendidikan dan perlindungan anak</footer>
      </div>
    </div>
  );
}
