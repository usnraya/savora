"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { experiences } from "@/lib/landing/content";
import styles from "./landing.module.css";

// Disclosure menu: a button toggles a list of real links; Escape and outside clicks close it.
export function ExploreMenu() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className={styles.explore} ref={root} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <button ref={button} type="button" className={styles.exploreButton} aria-expanded={open} aria-controls="menu-eksplorasi" onClick={() => setOpen((value) => !value)}>
        Eksplorasi <ChevronDown size={16} aria-hidden="true" className={open ? styles.chevronOpen : styles.chevron} />
      </button>
      {open && (
        <ul id="menu-eksplorasi" className={styles.exploreList}>
          {experiences.map((item) => (
            <li key={item.slug}>
              <Link href={`/jelajah/${item.slug}`} onClick={() => setOpen(false)}>
                <span className={styles.exploreDot} style={{ background: item.tone }} aria-hidden="true" />
                <span><strong>{item.name}</strong><small>{item.short === "Sekolah" || item.short === "Pemerintah" ? item.audience : `Pelajar ${item.short}`}</small></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
