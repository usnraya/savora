import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BookOpen, ClipboardCheck, Compass, Landmark, LogOut, MessageSquareWarning, School, ShieldCheck, Users } from "lucide-react";
import { logout } from "../login/actions";
import { createSupabaseClient } from "../../lib/supabase/server";
import { studentHomes } from "../../lib/auth/destination";
import { AppEntry, EntryRows, entryStyles as e } from "@/components/auth/app-entry";
import styles from "@/components/auth/auth.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pilih ruang — SAVORA" };

const spaces = [
  { role: "student_sd", href: studentHomes.student_sd, title: "SAVORA Play", note: "Ruang siswa SD", icon: <BookOpen size={20} /> },
  { role: "student_smp", href: studentHomes.student_smp, title: "SAVORA Connect", note: "Ruang siswa SMP", icon: <Users size={20} /> },
  { role: "student_sma", href: studentHomes.student_sma, title: "SAVORA Rise", note: "Ruang siswa SMA", icon: <Compass size={20} /> },
  { role: "school", href: "/sekolah/dashboard", title: "Ruang sekolah", note: "Portal untuk staf sekolah", icon: <School size={20} /> },
  { role: "government", href: "/pemerintah/dashboard", title: "Ruang pemerintah", note: "Portal untuk pemerintah daerah", icon: <Landmark size={20} /> },
] as const;

const studentRoles: readonly string[] = ["student_sd", "student_smp", "student_sma"];

export default async function AccountPage() {
  const supabase = await createSupabaseClient(false);
  if (!supabase) {
    return (
      <AppEntry back="/app" backLabel="Kembali" install={false} title="Akun belum tersedia">
        <p className={e.tip} role="status">Layanan masuk belum dikonfigurasi. Silakan coba lagi nanti.</p>
      </AppEntry>
    );
  }

  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/app");

  const roleResult = await supabase.rpc("my_experience_roles");
  const roles: string[] = roleResult.error || !Array.isArray(roleResult.data) ? [] : roleResult.data;
  const allowed = spaces.filter(({ role }) => roles.includes(role));

  // One authorized space: go straight there. The destination page re-checks the role on the server.
  if (allowed.length === 1) redirect(allowed[0].href);

  const isStudent = roles.some((role) => studentRoles.includes(role));

  return (
    <AppEntry install={isStudent} title="Pilih ruang" lede="Akunmu bisa membuka lebih dari satu ruang. Mau ke mana sekarang?">
      {allowed.length > 0 ? (
        <section className={e.card} aria-labelledby="ruang-judul">
          <h2 id="ruang-judul" className={e.sheetTitle}>Ruang yang tersedia</h2>
          <EntryRows label="Ruang akun tersedia" rows={allowed.map(({ href, title, note, icon }) => ({ href, title, note, icon }))} />
        </section>
      ) : (
        <p className={e.tip} role="status">
          Akun ini belum punya ruang. Hak akses diberikan lewat penugasan dari sekolah atau admin demo.
        </p>
      )}

      {isStudent ? (
        <EntryRows label="Bantuan" rows={[
          { href: "/lapor", title: "Pusat Laporan", note: "Ceritakan hal yang membuatmu tidak aman", icon: <MessageSquareWarning size={20} /> },
        ]} />
      ) : (
        <section className={e.card} aria-labelledby="petugas-judul">
          <h2 id="petugas-judul" className={e.sheetTitle}>Tugas petugas</h2>
          <EntryRows label="Tugas petugas" rows={[
            { href: "/moderasi", title: "Moderasi", note: "Tinjau cerita dan tanggapan", icon: <ShieldCheck size={20} /> },
            { href: "/penerimaan", title: "Penerimaan", note: "Laporan yang masuk", icon: <ClipboardCheck size={20} /> },
            { href: "/independen", title: "Jalur independen", note: "Untuk peninjau yang ditugaskan", icon: <Landmark size={20} /> },
          ]} />
          <p className={e.tip}>Halaman tugas menolak akun yang tidak ditugaskan.</p>
        </section>
      )}

      <form action={logout}>
        <button className={styles.secondary} type="submit"><LogOut size={18} aria-hidden="true" /> Keluar</button>
      </form>
    </AppEntry>
  );
}
