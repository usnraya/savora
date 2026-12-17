"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { experiences, navLinks } from "@/lib/landing/content";
import { Logo } from "./brand";
import { ExploreMenu } from "./explore-menu";
import styles from "./landing.module.css";

export function LandingNavbar() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header className={styles.nav}>
      <div className={`${styles.wrap} ${styles.navInner}`}>
        <Logo />
        <nav aria-label="Navigasi utama" className={styles.navLinks}>
          <Link href="/beranda#beranda">Beranda</Link>
          <ExploreMenu />
          <Link href="/beranda#safe-space">Ruang Aman</Link>
          <Link href="/beranda#cara-kerja">Cara Kerja</Link>
          <Link href="/beranda#tentang">Tentang</Link>
        </nav>
        <div className={styles.navActions}>
          <Link href="/portal" className={styles.navLogin}>Portal institusi</Link>
          <Link href="/app" className={styles.btnPrimary}>Buka App</Link>
        </div>
        <button type="button" className={styles.menuButton} aria-expanded={open} aria-controls="menu-seluler" aria-label={open ? "Tutup menu" : "Buka menu"} onClick={() => setOpen((value) => !value)}>
          {open ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
        </button>
      </div>
      {open && (
        <nav id="menu-seluler" aria-label="Menu seluler" className={styles.drawer}>
          <ul>
            <li><Link href={navLinks[0].href} onClick={close}>{navLinks[0].label}</Link></li>
            <li>
              <p className={styles.drawerLabel}>Eksplorasi</p>
              <ul className={styles.drawerSub}>
                {experiences.map((item) => <li key={item.slug}><Link href={`/jelajah/${item.slug}`} onClick={close}>{item.name} <small>{item.short}</small></Link></li>)}
              </ul>
            </li>
            {[{label:"Ruang Aman",href:"/beranda#safe-space"},{label:"Cara Kerja",href:"/beranda#cara-kerja"},{label:"Unduh",href:"/beranda#unduh"}].map((item) => <li key={item.href}><Link href={item.href} onClick={close}>{item.label}</Link></li>)}
          </ul>
          <div className={styles.drawerActions}>
            <Link href="/portal" className={styles.btnGhost} onClick={close}>Portal institusi</Link>
            <Link href="/app" className={styles.btnPrimary} onClick={close}>Buka App</Link>
          </div>
        </nav>
      )}
    </header>
  );
}
