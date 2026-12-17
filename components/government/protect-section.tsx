import Link from 'next/link';
import { ArrowRight, BarChart3, Building2, ClipboardCheck, FileText, Handshake, ShieldCheck, Users } from 'lucide-react';
import { authedClient, call, guard } from '@/lib/protection/rpc';
import { caseStatuses, formatDate, label, reportCategories, riskLevels, caseCode } from '@/lib/protection/labels';
import type { GovReferral } from './protect-data';
import { ReferralDirectory } from '@/components/school/referral-directory';
import styles from './government.module.css';

const modules = {
  monitoring: { title: 'Monitoring tindak lanjut', icon: ClipboardCheck },
  koordinasi: { title: 'Koordinasi lintas lembaga', icon: Handshake },
  sekolah: { title: 'Direktori sekolah', icon: Building2 },
  lembaga: { title: 'Direktori lembaga', icon: ShieldCheck },
  analitik: { title: 'Analitik wilayah', icon: BarChart3 },
  pemetaan: { title: 'Pemetaan agregat', icon: Building2 },
  program: { title: 'Program pencegahan', icon: FileText },
  laporan: { title: 'Laporan & evaluasi', icon: FileText },
  tim: { title: 'Tim & hak akses', icon: Users },
  audit: { title: 'Audit aktivitas', icon: ClipboardCheck },
  keamanan: { title: 'Keamanan data', icon: ShieldCheck },
  pengaturan: { title: 'Pengaturan', icon: Building2 },
} as const;

type Section = keyof typeof modules;
const supported = (value: string): value is Section => Object.hasOwn(modules, value);

export async function ProtectSection({ section }: { section: string }) {
  if (!supported(section)) return null;
  const pageConfig = modules[section];
  const Icon = pageConfig.icon;

  if (section === 'monitoring') {
    const result = await call<GovReferral[]>(await authedClient(false), 'gov_referrals');
    const referrals = guard(result);
    const active = (referrals ?? []).filter((item) => !['closed'].includes(item.status));
    return (
      <>
        <p className={styles.eyebrow}>KOORDINASI · SIMULASI</p><h1 className={styles.title}>Tindak lanjut rujukan</h1>
        <p className={styles.intro}>Hanya rujukan yang ditugaskan kepada akun ini. Bukan seluruh kasus wilayah.</p>
        <p className={styles.notice}>Tidak ada notifikasi atau pengingat otomatis. Tenggat dan aktivitas lanjut tidak dikumpulkan oleh backend saat ini.</p>
        <section className={styles.panel} style={{ marginTop: 18 }} aria-labelledby="aktif"><div className={styles.panelHead}><h2 id="aktif">Rujukan terbuka</h2><span className={styles.badge}>Cakupan akunmu</span></div>
          {referrals === null ? <p className={styles.empty}>Rujukan tidak dapat dimuat: {result.ok ? 'coba lagi' : result.reason}.</p> : active.length === 0 ? <p className={styles.empty}>Tidak ada rujukan terbuka yang ditugaskan kepadamu.</p> : (
            <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th scope="col">Referensi</th><th scope="col">Kategori</th><th scope="col">Prioritas awal</th><th scope="col">Status</th><th scope="col">Diterima</th><th scope="col">Detail</th></tr></thead><tbody>
              {active.map((item) => <tr key={item.referral_id}><td>{caseCode(item.case_reference)}</td><td>{label(reportCategories, item.category)}</td><td>{item.needs_immediate_help ? 'Sinyal bantuan segera' : 'Tidak ditandai'}</td><td>{label(caseStatuses, item.status)} · {label(riskLevels, item.risk_level)}</td><td>{formatDate(item.referred_at)}</td><td><Link href={`/pemerintah/kasus?ref=${item.referral_id}`}>Buka</Link></td></tr>)}
            </tbody></table></div>
          )}
        </section>
      </>
    );
  }

  const sensitiveAnalytics = section === 'analitik' || section === 'pemetaan' || section === 'laporan';
  return (
    <>
      <p className={styles.eyebrow}>SAVORA PROTECT · SIMULASI</p>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Icon size={24} aria-hidden="true" color="#245ea8" /><h1 className={styles.title}>{pageConfig.title}</h1></div>
      <p className={styles.intro}>Modul institusi untuk prototipe demo SAVORA Protect.</p>
      {sensitiveAnalytics ? (
        <div className={styles.notice} role="status"><strong>Belum tersedia.</strong> Statistik wilayah dan pemetaan dinonaktifkan sementara: query agregat yang ada belum membatasi cakupan organisasi. Kami tidak akan menampilkan hitungan seluruh proyek kepada akun institusi sampai batas wilayah dan kebijakan pengungkapan kelompok kecil diuji.</div>
      ) : (
        <div className={styles.notice}><strong>Belum tersedia.</strong> Belum ada backend berwenang untuk {pageConfig.title.toLowerCase()}. Halaman ini tidak membuat data, daftar lembaga, kontak, tugas, atau tindakan palsu.</div>
      )}
      <section className={styles.panel} style={{ marginTop: 20 }} aria-labelledby="sekarang"><h2 id="sekarang">Yang dapat dilakukan sekarang</h2>
        <p>Kelola rujukan yang ditugaskan dari <Link href="/pemerintah/kasus" className={styles.link}>Inbox rujukan <ArrowRight size={15} aria-hidden="true" /></Link>. Sistem memeriksa akses pada setiap permintaan.</p>
        <p>Semua identitas, lembaga, angka, dan skenario pada lingkungan ini harus tetap fiktif. Tidak ada kerja sama atau kontak pihak nyata.</p>
      </section>
      {section === 'koordinasi' && <ReferralDirectory />}
    </>
  );
}
