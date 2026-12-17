'use client';

import { useState } from 'react';
import Link from 'next/link';
import styles from './school.module.css';

type DemoSection = 'verifikasi' | 'pelajar' | 'edukasi' | 'analitik' | 'tim' | 'audit' | 'pengaturan';

const content: Record<DemoSection, { title: string; intro: string; heading: string; rows: { title: string; detail: string; status: string }[] }> = {
  verifikasi: { title: 'Verifikasi pelajar', intro: 'Latihan meninjau permintaan akun contoh.', heading: 'Permintaan contoh', rows: [
    { title: 'Pelajar contoh A', detail: 'Jenjang SD · permintaan contoh', status: 'Menunggu' },
    { title: 'Pelajar contoh B', detail: 'Jenjang SMP · permintaan contoh', status: 'Menunggu' },
  ] },
  pelajar: { title: 'Data pelajar', intro: 'Contoh daftar akun, bukan daftar pelajar sekolah.', heading: 'Akun contoh', rows: [
    { title: 'Pelajar contoh A', detail: 'Jenjang SD', status: 'Aktif' },
    { title: 'Pelajar contoh B', detail: 'Jenjang SMP', status: 'Aktif' },
    { title: 'Pelajar contoh C', detail: 'Jenjang SMA', status: 'Tidak aktif' },
  ] },
  edukasi: { title: 'Program edukasi', intro: 'Contoh kegiatan pencegahan untuk perencanaan.', heading: 'Kegiatan contoh', rows: [
    { title: 'Mengenali batasan diri', detail: 'Diskusi kelas · jenjang SD', status: 'Rencana' },
    { title: 'Menjadi teman yang suportif', detail: 'Diskusi kelas · jenjang SMP', status: 'Rencana' },
    { title: 'Keamanan di ruang digital', detail: 'Diskusi kelas · jenjang SMA', status: 'Rencana' },
  ] },
  analitik: { title: 'Analitik sekolah', intro: 'Contoh ringkasan kegiatan; bukan statistik sekolah atau kasus.', heading: 'Kegiatan contoh per jenjang', rows: [
    { title: 'SD', detail: 'Kegiatan edukasi contoh', status: '2 kegiatan' },
    { title: 'SMP', detail: 'Kegiatan edukasi contoh', status: '3 kegiatan' },
    { title: 'SMA', detail: 'Kegiatan edukasi contoh', status: '1 kegiatan' },
  ] },
  tim: { title: 'Tim dan hak akses', intro: 'Ilustrasi pembagian tugas, bukan daftar anggota atau hak akses aktual.', heading: 'Peran contoh', rows: [
    { title: 'Koordinator contoh', detail: 'Koordinasi kegiatan perlindungan', status: 'Ilustrasi' },
    { title: 'Pendamping contoh', detail: 'Mendampingi tindak lanjut sesuai penugasan', status: 'Ilustrasi' },
  ] },
  audit: { title: 'Audit aktivitas', intro: 'Ilustrasi catatan aktivitas, bukan log audit aplikasi.', heading: 'Aktivitas contoh', rows: [
    { title: 'Kegiatan edukasi ditinjau', detail: 'Contoh aktivitas · 10 Januari 2025', status: 'Simulasi' },
    { title: 'Permintaan akun ditinjau', detail: 'Contoh aktivitas · 9 Januari 2025', status: 'Simulasi' },
  ] },
  pengaturan: { title: 'Pengaturan sekolah', intro: 'Pratinjau preferensi tampilan untuk sekolah contoh.', heading: 'Profil contoh', rows: [
    { title: 'Sekolah Contoh', detail: 'Nama fiktif untuk simulasi', status: 'Demo' },
    { title: 'Jenis tampilan', detail: 'Ringkasan kegiatan edukasi', status: 'Contoh' },
  ] },
};

export function SchoolDemo({ section }: { section: DemoSection }) {
  const info = content[section];
  const [filter, setFilter] = useState('Semua');
  const [decisions, setDecisions] = useState<Record<string, string>>({});
  const [view, setView] = useState('Ringkas');
  const rows = info.rows.filter((row) => filter === 'Semua' || row.detail.includes(filter));

  return <>
    <p className={styles.eyebrow}>SIMULASI SEKOLAH</p>
    <h1 className={styles.title}>{info.title}</h1>
    <p className={styles.intro}>{info.intro}</p>
    <p className={styles.notice}>Semua data di halaman ini fiktif. Tidak terhubung ke data sekolah; perubahan hanya berlaku sementara di halaman ini dan tidak disimpan. Jangan masukkan data pribadi atau kasus nyata.</p>
    <section className={styles.panel} style={{ marginTop: 20 }} aria-labelledby="demo-heading">
      <div className={styles.panelHead}><h2 id="demo-heading">{info.heading}</h2><span className={styles.badge}>Data fiktif</span></div>
      {section === 'pelajar' && <p><label>Filter jenjang{' '}<select value={filter} onChange={(event) => setFilter(event.target.value)}><option>Semua</option><option>SD</option><option>SMP</option><option>SMA</option></select></label></p>}
      <ul className={styles.list}>{rows.map((row) => <li key={row.title}>
        <strong>{row.title}</strong>{' '}<span className={styles.badge}>{decisions[row.title] ?? row.status}</span>
        <small>{row.detail}</small>
        {section === 'verifikasi' && <div className={styles.actions}>
          <button type="button" className={styles.buttonQuiet} onClick={() => setDecisions({ ...decisions, [row.title]: 'Disetujui dalam simulasi' })}>Simulasikan persetujuan</button>
          <button type="button" className={styles.buttonQuiet} onClick={() => setDecisions({ ...decisions, [row.title]: 'Ditolak dalam simulasi' })}>Simulasikan penolakan</button>
        </div>}
      </li>)}</ul>
      {section === 'verifikasi' && <p>Keputusan simulasi tidak memverifikasi akun atau memberikan hak akses.</p>}
      {section === 'tim' && <p>Penugasan dan hak akses hanya ditetapkan melalui proses tepercaya, bukan halaman ini.</p>}
      {section === 'audit' && <p>Halaman ini tidak menampilkan atau mencari log audit yang sebenarnya.</p>}
      {section === 'pengaturan' && <p><label>Preferensi contoh{' '}<select value={view} onChange={(event) => setView(event.target.value)}><option>Ringkas</option><option>Terperinci</option></select></label> Pilihan simulasi: {view}. Tidak mengubah pengaturan sekolah.</p>}
      {section === 'edukasi' && <Link href="/sd" className={styles.panelLink}>Lihat latihan publik SD</Link>}
      {section === 'analitik' && <Link href="/sekolah/dashboard" className={styles.panelLink}>Kembali ke ringkasan pribadi</Link>}
    </section>
  </>;
}

