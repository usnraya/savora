import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Clock } from "lucide-react";
import { MascotCard, type AshaPose } from "@/components/landing/art";
import styles from "@/components/landing/landing.module.css";
import { PageShell } from "@/components/landing/page-shell";
import { experienceBySlug, experiences, statusLabel } from "@/lib/landing/content";

const pose: Record<string, AshaPose> = { play: "learning", connect: "support", rise: "future", school: "welcome", protect: "support" };

export function generateStaticParams() {
  return experiences.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const item = experienceBySlug((await params).slug);
  return item ? { title: `${item.name} — SAVORA`, description: item.summary } : {};
}

// Public, read-only preview. Choosing an experience here never grants a role; roles come from the server.
export default async function Experience({ params }: { params: Promise<{ slug: string }> }) {
  const item = experienceBySlug((await params).slug);
  if (!item) notFound();
  return (
    <PageShell>
      <div className={styles.subMain}>
        <Link href="/beranda#eksplorasi" className={styles.backLink}><ArrowLeft size={18} aria-hidden="true" /> Semua pengalaman</Link>
        <div className={styles.previewHero} style={{ background: item.tone }}>
          <div>
            <p className={styles.label}>{item.audience.toUpperCase()}</p>
            <h1>{item.name}</h1>
            <p><strong>{item.headline}</strong> {item.summary}</p>
            <div className={styles.heroActions}>
              {item.tryHref && <Link href={item.tryHref} className={styles.btnPrimaryLg}>{item.tryLabel}</Link>}
              <Link href="/persiapan" className={item.tryHref ? styles.btnGhostLg : styles.btnPrimaryLg}>Mulai Perjalananmu</Link>
            </div>
          </div>
          <div className={styles.previewArt} aria-hidden="true"><MascotCard pose={pose[item.slug]} label="Asha" /></div>
        </div>
        <section className={styles.panel} aria-labelledby="fitur-pengalaman">
          <h2 id="fitur-pengalaman">Fitur dan statusnya</h2>
          <p>Status mengikuti kondisi prototipe saat ini. Fitur bertanda rencana belum dapat digunakan.</p>
          <ul className={styles.featureList}>
            {item.features.map((feature) => (
              <li key={feature.text}>
                <span>{feature.text}</span>
                <span className={feature.status === "tersedia" ? styles.tagOn : styles.tagSoon}>
                  {feature.status === "tersedia" ? <Check size={12} aria-hidden="true" /> : <Clock size={12} aria-hidden="true" />} {statusLabel[feature.status]}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className={styles.panel} aria-labelledby="akses">
          <h2 id="akses">Cara mengakses</h2>
          <p>Halaman ini hanya pratinjau dan tidak memberi akses apa pun. {item.slug === "play" ? "Latihan SD terbuka tanpa akun dan tidak menyimpan jawaban." : "Fitur yang tersedia memerlukan akun demo fiktif yang disiapkan operator; peran diperiksa di server, bukan dari pilihan di halaman ini."} Jangan memasukkan data pribadi atau kejadian nyata.</p>
        </section>
      </div>
    </PageShell>
  );
}
