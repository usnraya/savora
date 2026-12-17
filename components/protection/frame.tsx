import Link from "next/link";
import { LogOut, ShieldCheck } from "lucide-react";
import { logout } from "@/app/login/actions";
import { flashFor } from "@/lib/protection/messages";
import styles from "./protection.module.css";

export type NavLink = { href: string; text: string };

// Standalone page chrome for student and staff screens outside the role workspace.
export function Frame({ eyebrow, title, intro, flash, links = [], wide = false, children }: {
  eyebrow: string; title: string; intro?: string; flash?: string; links?: NavLink[]; wide?: boolean; children: React.ReactNode;
}) {
  const message = flashFor(flash);
  return (
    <div className={styles.page}>
      <a className={styles.skip} href="#konten">Lewati ke konten</a>
      <header className={styles.top}>
        <Link href="/akun" className={styles.brand}><ShieldCheck size={22} aria-hidden="true" /> SAVORA</Link>
        <nav aria-label="Navigasi halaman" className={styles.links}>
          {links.map((link) => <Link key={link.href} href={link.href}>{link.text}</Link>)}
          <Link href="/akun">Akun</Link>
          <form action={logout}><button type="submit"><LogOut size={16} aria-hidden="true" /> Keluar</button></form>
        </nav>
      </header>
      <main id="konten" tabIndex={-1} className={`${styles.main} ${wide ? styles.wide : ""}`}>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h1>{title}</h1>
        {intro && <p className={styles.intro}>{intro}</p>}
        {message && <p role={message.tone === "error" ? "alert" : "status"} className={`${styles.flash} ${message.tone === "ok" ? styles.flashOk : styles.flashError}`}>{message.text}</p>}
        {children}
      </main>
    </div>
  );
}

export function Notice({ children, safety = false }: { children: React.ReactNode; safety?: boolean }) {
  return <p className={`${styles.note} ${safety ? styles.safety : ""}`}>{children}</p>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className={styles.empty}>{children}</p>;
}

export function Badge({ children, tone }: { children: React.ReactNode; tone?: "warn" | "danger" }) {
  const extra = tone === "warn" ? styles.badgeWarn : tone === "danger" ? styles.badgeDanger : "";
  return <span className={`${styles.badge} ${extra}`}>{children}</span>;
}
