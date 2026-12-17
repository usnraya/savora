import Link from "next/link";
import { Archive, FileText, Inbox, MessageCircleHeart } from "lucide-react";
import { roles, type WorkspaceRole } from "./roles";
import { WorkspaceShell } from "./shell";
import styles from "./workspace.module.css";

type Action = { href: string; title: string; text: string; Icon: typeof Inbox };

const report: Action = { href: "/lapor", title: "Pusat Laporan", text: "Laporkan sesuatu secara rahasia dan lihat perkembangannya.", Icon: FileText };
const safeSpace: Action = { href: "/ruang-aman", title: "Ruang Aman", text: "Bercerita dengan nama samaran. Dibaca moderator sebelum terbit.", Icon: MessageCircleHeart };

const actions: Record<WorkspaceRole, Action[]> = {
  sd: [{ href: "/sd/app", title: "Aplikasi SAVORA Play", text: "Belajar, bermain, prestasi, profil, dan bantuan.", Icon: Archive }, report],
  smp: [{ href: "/smp/app", title: "Aplikasi SAVORA Connect", text: "Safe Space, belajar, komunitas, profil, dan bantuan.", Icon: Archive }, safeSpace, report],
  sma: [safeSpace, report],
  sekolah: [{ href: "/sekolah/kasus", title: "Pusat Perlindungan Sekolah", text: "Kasus yang ditugaskan kepadamu.", Icon: Archive }],
  pemerintah: [{ href: "/pemerintah/dashboard", title: "SAVORA Protect", text: "Koordinasi kasus, rujukan, monitoring, dan analitik wilayah.", Icon: Archive }],
};

export function Dashboard({ role, shell = false, summary }: { role: WorkspaceRole; shell?: boolean; summary?: React.ReactNode }) {
  const content = <>
    <p className={styles.eyebrow}>RUANG {roles[role].label.toUpperCase()}</p>
    <h1>Beranda akun</h1>
    <p className={styles.intro}>Selamat datang di ruang {roles[role].audience.toLowerCase()}.</p>
    <div className={styles.notice}><strong>Ini adalah prototipe.</strong> Semua data bersifat fiktif dan tidak ada lembaga atau petugas nyata yang terlibat. Jangan masukkan informasi pribadi atau sensitif.</div>
    {summary}
    <section className={styles.empty} aria-labelledby="layanan-title">
      <h2 id="layanan-title">Layanan tersedia</h2>
      <ul className={styles.actionList}>
        {actions[role].map(({ href, title, text, Icon }) => (
          <li key={href}><Link href={href}><Icon size={22} aria-hidden="true" /><span><strong>{title}</strong><br />{text}</span></Link></li>
        ))}
      </ul>
    </section>
  </>;
  return shell ? <WorkspaceShell role={role}>{content}</WorkspaceShell> : content;
}
