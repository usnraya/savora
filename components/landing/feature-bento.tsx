import Link from "next/link";
import { ArrowRight, Check, Compass, FileText, GraduationCap, Users } from "lucide-react";
import { statusLabel, type Status } from "@/lib/landing/content";
import { MascotCard, Trophy } from "./art";
import styles from "./landing.module.css";

function Tag({ status }: { status: Status }) {
  return <span className={status === "tersedia" ? styles.tagOn : styles.tagSoon}>{statusLabel[status]}</span>;
}

const quest = [
  ["Matematika", "Pecahan dan persen", 70],
  ["Bahasa Indonesia", "Ide pokok paragraf", 40],
  ["Keamanan digital", "Menjaga informasi pribadi", 90],
] as const;

const track = [
  ["Terkirim", "Laporan tercatat di sistem demonstrasi."],
  ["Diterima", "Tim penerima meninjau laporanmu."],
  ["Sedang dinilai", "Petugas menilai langkah yang tepat."],
] as const;

export function FeatureBento() {
  return (
    <section id="fitur" className={`${styles.wrap} ${styles.section}`} aria-labelledby="judul-fitur">
      <div className={styles.headLeft}>
        <p className={styles.label}>FEATURES</p>
        <h2 id="judul-fitur" className={styles.h2}>Lebih dari sekadar belajar.</h2>
        <p className={styles.lede}>Tampilan di bawah adalah contoh dengan data fiktif. Label menunjukkan mana yang sudah ada di prototipe dan mana yang masih rencana.</p>
      </div>
      <div className={styles.bento}>
        <article className={`${styles.cell} ${styles.cellQuest}`}>
          <div className={styles.cellText}>
            <Tag status="tersedia" />
            <h3>Learning Quest</h3>
            <p>Latihan per mata pelajaran dengan umpan balik langsung. Latihan kelas 6 sudah bisa dicoba tanpa akun. Dengan akun dari sekolah, hasil, XP, level, dan tantangan tersimpan.</p>
            <Link href="/sd" className={styles.cardLink}>Coba latihan SD <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <div className={styles.questPanel} role="group" aria-label="Contoh kemajuan belajar, fiktif">
            <p className={styles.demoNote}>Contoh tampilan kemajuan</p>
            {quest.map(([subject, topic, value]) => (
              <div key={subject} className={styles.questRow}>
                <div><strong>{subject}</strong><small>{topic}</small></div>
                <div className={styles.bar} aria-hidden="true"><span style={{ width: `${value}%` }} /></div>
              </div>
            ))}
          </div>
          <div className={styles.cellMascot} aria-hidden="true"><MascotCard pose="learning" label="Asha membawa buku" /></div>
        </article>

        <article className={`${styles.cell} ${styles.cellLeague}`}>
          <div className={styles.trophy} aria-hidden="true"><Trophy /></div>
          <Tag status="tersedia" />
          <h3>Tanding cerdas cermat</h3>
          <p>Tantang pemain sekelas setiap hari. Menang menambah poin, kalah mengurangi. Makin tinggi peringkat, makin besar tantangannya.</p>
          <p className={styles.demoNote}>Leaderboard sekolah sampai nasional, nama samaran, maks. 10 tanding per hari.</p>
        </article>

        <article className={`${styles.cell} ${styles.cellCircle}`}>
          <Tag status="rencana" />
          <h3>Study Circle</h3>
          <p>Kelompok belajar kecil bertopik, tanpa pesan langsung.</p>
          <div className={styles.circle} aria-hidden="true"><span style={{ background: "#FFE5A0" }}>A</span><span style={{ background: "#DDF5E8" }}>R</span><span style={{ background: "#F1EDFF" }}>K</span><Users size={18} /></div>
        </article>

        <article className={`${styles.cell} ${styles.cellShield}`}>
          <Tag status="tersedia" />
          <h3>SAVORA Shield</h3>
          <p>Laporan rahasia dan panduan bantuan. Bukti tidak wajib.</p>
          <ol className={styles.steps}>
            <li>Pilih kategori</li><li>Ceritakan</li><li>Dapat nomor referensi</li>
          </ol>
          <Link href="/bantuan" className={styles.cardLink}>Panduan bantuan <ArrowRight size={16} aria-hidden="true" /></Link>
        </article>

        <article className={`${styles.cell} ${styles.cellPath}`}>
          <Tag status="rencana" />
          <h3>Future Path</h3>
          <p>Menjelajahi jurusan, kampus, dan karier.</p>
          <p className={styles.pathLine} aria-hidden="true"><Compass size={18} /> Minat <i /> Jurusan <i /> Kampus <i /> Karier</p>
          <GraduationCap className={styles.pathIcon} size={28} aria-hidden="true" />
        </article>

        <article className={`${styles.cell} ${styles.cellTrack}`}>
          <div>
            <Tag status="tersedia" />
            <h3>SAVORA Track</h3>
            <p>Pelapor melihat status dan pesan yang ditujukan untuknya. Catatan internal dan nama petugas tidak pernah ditampilkan.</p>
          </div>
          <ol className={styles.track} aria-label="Contoh linimasa status, fiktif">
            {track.map(([status, text], index) => (
              <li key={status}><span className={styles.trackDot}>{index + 1}</span><div><strong>{status}</strong><small>{text}</small></div></li>
            ))}
          </ol>
        </article>

        <article className={`${styles.cell} ${styles.cellSafety}`}>
          <div>
            <Tag status="tersedia" />
            <h3>Digital Safety</h3>
            <p>Latihan anti-perundungan dan keamanan digital untuk kelas 6.</p>
            <Link href="/sd/belajar" className={styles.cardLink}>Coba latihan <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <div className={styles.quiz} role="group" aria-label="Contoh soal, fiktif">
            <p><FileText size={16} aria-hidden="true" /> Seseorang di game meminta alamat rumahmu. Apa yang kamu lakukan?</p>
            <span className={styles.optionRight}><Check size={14} aria-hidden="true" /> Tidak memberi tahu dan bercerita pada orang dewasa tepercaya</span>
            <span className={styles.option}>Memberi tahu supaya dapat hadiah</span>
          </div>
        </article>
      </div>
    </section>
  );
}
