import styles from './school.module.css';

// Fictional demonstration contacts only. No real institution is contacted by this component.
const contacts = [
  { name: 'Pusat Perlindungan Anak Nusantara', role: 'Lembaga perlindungan anak (fiktif)', person: 'Petugas rujukan demo', channel: 'rujukan@example.invalid' },
  { name: 'Layanan Pendamping Keluarga Cendekia', role: 'Layanan pendampingan keluarga (fiktif)', person: 'Koordinator demo', channel: 'pendamping@example.invalid' },
] as const;

export function ReferralDirectory() {
  return (
    <section className={styles.panel} style={{ marginTop: 20 }} aria-labelledby="direktori-demo">
      <div className={styles.panelHead}><h2 id="direktori-demo">Direktori mitra simulasi</h2><span className={styles.badge}>DATA FIKTIF</span></div>
      <p>Daftar berikut hanya contoh antarmuka. Alamat tidak aktif; tidak ada pesan yang dikirim dan tidak ada kerja sama dengan lembaga nyata.</p>
      <ul className={styles.list}>
        {contacts.map((contact) => (
          <li key={contact.name}><strong>{contact.name}</strong><small>{contact.role}</small><small>Kontak: {contact.person} · {contact.channel}</small></li>
        ))}
      </ul>
      <p>Rujukan aktual di prototipe hanya dapat dilakukan dari detail kasus yang ditugaskan. Direktori ini tidak terhubung ke alur rujukan.</p>
    </section>
  );
}
