"use client";

import Link from "next/link";
import { useState } from "react";
import { EyeOff, HeartHandshake, LifeBuoy, ShieldCheck } from "lucide-react";
import styles from "./landing.module.css";

const supports = ["Aku mendukungmu", "Terima kasih sudah bercerita", "Kamu tidak sendiri"] as const;

// Static demonstration. Nothing is sent anywhere; real support choices are never counted or shown.
export function SafeSpacePreview() {
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <div className={styles.phone} role="group" aria-label="Contoh tampilan Safe Space dengan cerita fiktif">
      <div className={styles.phoneTop}>
        <span className={styles.demoTag}>Contoh fiktif</span>
        <span className={styles.phoneTitle}>Ruang Aman</span>
      </div>
      <article className={styles.story}>
        <header className={styles.storyHead}>
          <span className={styles.avatarLg} aria-hidden="true"><EyeOff size={20} /></span>
          <div><strong>Bintang Biru 4821</strong><small>Nama samaran acak · topik: Cerita positif</small></div>
        </header>
        <p>Hari ini aku berani bilang &ldquo;tidak&rdquo; waktu teman-teman mengajak mengejek seorang anak. Awalnya takut, tapi sekarang lega. Terima kasih sudah membaca.</p>
        <ul className={styles.indicators}>
          <li><EyeOff size={15} aria-hidden="true" /> Nama asli tidak ditampilkan</li>
          <li><ShieldCheck size={15} aria-hidden="true" /> Ditinjau moderator sebelum terbit</li>
        </ul>
      </article>
      <fieldset className={styles.supportSet}>
        <legend>Kirim dukungan (tidak dihitung)</legend>
        <div className={styles.supportRow}>
          {supports.map((text) => (
            <button key={text} type="button" className={chosen === text ? styles.supportOn : styles.support} aria-pressed={chosen === text} onClick={() => setChosen(chosen === text ? null : text)}>
              <HeartHandshake size={15} aria-hidden="true" /> {text}
            </button>
          ))}
        </div>
        <p className={styles.supportNote} role="status">{chosen ? "Dukungan terpilih. Ini hanya contoh; tidak ada yang dikirim." : "Tidak ada jumlah suka atau pengikut."}</p>
      </fieldset>
      <Link href="/bantuan" className={styles.privateHelp}><LifeBuoy size={16} aria-hidden="true" /> Butuh bantuan pribadi? Lihat jalur bantuan rahasia</Link>
    </div>
  );
}
