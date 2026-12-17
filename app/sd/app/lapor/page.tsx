import Link from 'next/link';
import { ChevronDown, ChevronRight, ChevronUp, CircleHelp, Clock, EyeOff, Hand, MessageCircleWarning, ShieldAlert, Siren, Smartphone, UserX } from 'lucide-react';
import { SdIcon } from '@/components/student-app/sd-icon';
import { AppHeader, Empty, Flash } from '@/components/student-app/ui';
import styles from '@/components/student-app/app.module.css';
import { caseStatuses, formatDate, label, reportCategories, caseCode } from '@/lib/protection/labels';
import { authedClient, call, guard } from '@/lib/protection/rpc';
import { markSeen } from '@/lib/student/inbox-server';
import { submitChildReport } from './actions';

// Newest reports first; older ones open with "Lihat semua laporan".
const LIMIT = 3;

type Item = { report_id: string; case_reference: string; category: string; status: string; created_at: string };

// Child-friendly words for the same categories the server accepts (lib/protection/labels.ts).
const kinds: { id: keyof typeof reportCategories; text: string; Icon: typeof Hand; tone: string }[] = [
  { id: 'bullying_verbal', text: 'Diejek atau dikatai', Icon: MessageCircleWarning, tone: 'rk_sun' },
  { id: 'bullying_fisik', text: 'Dipukul, didorong, atau disakiti', Icon: Hand, tone: 'rk_rose' },
  { id: 'pengucilan_sosial', text: 'Dijauhi atau tidak diajak main', Icon: UserX, tone: 'rk_lilac' },
  { id: 'cyberbullying', text: 'Diganggu lewat HP atau internet', Icon: Smartphone, tone: 'rk_sky' },
  { id: 'intimidasi', text: 'Diancam atau ditakut-takuti', Icon: ShieldAlert, tone: 'rk_peach' },
  { id: 'merasa_tidak_aman', text: 'Ada yang membuatku takut atau tidak nyaman', Icon: EyeOff, tone: 'rk_mint' },
  { id: 'lainnya', text: 'Hal lain', Icon: CircleHelp, tone: 'rk_grey' },
];

const contacts = [
  { id: 'aplikasi_saja', text: 'Kabari aku lewat aplikasi ini' },
  { id: 'wali_terpercaya', text: 'Boleh hubungi orang tua atau waliku' },
  { id: 'jangan_hubungi_dulu', text: 'Jangan hubungi aku dulu' },
] as const;

export default async function ChildReport({ searchParams }: { searchParams: Promise<{ pesan?: string; lihat?: string }> }) {
  const { pesan, lihat } = await searchParams;
  const all = lihat === 'semua';
  const supabase = await authedClient(false);
  const items = guard(await call<Item[]>(supabase, 'my_reports'));
  await markSeen(supabase, 'lapor');
  return (
    <>
      <AppHeader title="Lapor Bantuan" back="/sd/app/bantuan" />
      <section className={styles.banner} aria-labelledby="berani" style={{ background: 'linear-gradient(135deg, #ffe1e6, #fff1f3)', boxShadow: '0 6px 0 #f3b3bf' }}>
        <div>
          <h1 id="berani" className={styles.bannerLead}>Kamu berani bercerita. Itu hebat!</h1>
          <p style={{ color: '#7a2e3b' }}>Isi 4 langkah pendek. Tidak perlu bukti. Ini bukan salahmu.</p>
        </div>
        <div className={styles.bannerArt}><SdIcon name="bantuan" size={120} /></div>
      </section>

      <p className={styles.repDanger} role="note"><Siren size={22} aria-hidden="true" /><span><strong>Dalam bahaya sekarang?</strong> Pergi ke tempat aman dan cari orang dewasa terdekat. Aplikasi ini bukan layanan darurat.</span></p>
      <Flash code={pesan} />

      <form action={submitChildReport} className={styles.repForm} aria-label="Formulir Lapor Bantuan">
        <fieldset className={styles.repStep}>
          <legend><span className={styles.repNo} aria-hidden="true">1</span>Apa yang terjadi?</legend>
          <p className={styles.repHint}>Pilih satu yang paling mirip.</p>
          <div className={styles.repKinds}>
            {kinds.map(({ id, text, Icon, tone }, i) => (
              <label key={id} className={`${styles.repKind} ${styles[tone]}`}>
                <input type="radio" name="category" value={id} required={i === 0} className={styles.repInput} />
                <span className={styles.repIcon} aria-hidden="true"><Icon size={26} /></span>
                <span>{text}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className={styles.repStep}>
          <legend><span className={styles.repNo} aria-hidden="true">2</span>Ceritakan sedikit</legend>
          <label htmlFor="description" className={styles.repLabel}>Tulis dengan kata-katamu sendiri</label>
          <p className={styles.repHint} id="cerita-bantu">Boleh satu kalimat saja. Kalau bisa: di mana, kapan, dan apa yang terjadi. Jangan tulis nama asli; ini akun contoh.</p>
          <textarea id="description" name="description" className={styles.repText} required maxLength={3000} aria-describedby="cerita-bantu" placeholder="Contoh: Tadi waktu istirahat, ada yang terus mengejekku di kantin." />
        </fieldset>

        <fieldset className={styles.repStep}>
          <legend><span className={styles.repNo} aria-hidden="true">3</span>Kamu butuh bantuan sekarang?</legend>
          <div className={styles.repPair}>
            <label className={`${styles.repChoice} ${styles.repUrgent}`}><input type="radio" name="help" value="ya" className={styles.repInput} /><Siren size={24} aria-hidden="true" /><span>Ya, sekarang</span></label>
            <label className={styles.repChoice}><input type="radio" name="help" value="tidak" defaultChecked className={styles.repInput} /><Clock size={24} aria-hidden="true" /><span>Bisa nanti</span></label>
          </div>
        </fieldset>

        <fieldset className={styles.repStep}>
          <legend><span className={styles.repNo} aria-hidden="true">4</span>Bagaimana kami mengabarimu?</legend>
          <div className={styles.repList}>
            {contacts.map(({ id, text }, i) => (
              <label key={id} className={styles.repChoice}><input type="radio" name="contact" value={id} defaultChecked={i === 0} className={styles.repInput} /><span className={styles.repDot} aria-hidden="true" /><span>{text}</span></label>
            ))}
          </div>
          <label className={`${styles.repChoice} ${styles.repCheck}`}><input type="checkbox" name="staff" className={styles.repInput} /><span className={styles.repBox} aria-hidden="true" /><span>Ini tentang guru atau orang dewasa di sekolah</span></label>
          <p className={styles.repHint}>Kalau dicentang, laporanmu ditangani pihak di luar sekolah, bukan oleh sekolahmu.</p>
        </fieldset>

        <button type="submit" className={`${styles.btn} ${styles.btnBlock}`}>Kirim laporan</button>
        <p className={styles.repHint} style={{ textAlign: 'center' }}>Hanya orang dewasa yang bertugas yang bisa membaca laporanmu.</p>
      </form>

      <section className={styles.section} aria-labelledby="sesudah">
        <h2 id="sesudah">Setelah kamu melapor</h2>
        <ol className={styles.repAfter}>
          <li><strong>Laporanmu tersimpan</strong><span>Kamu dapat nomor laporan.</span></li>
          <li><strong>Orang dewasa yang bertugas membacanya</strong><span>Di prototipe ini belum ada petugas nyata.</span></li>
          <li><strong>Kamu bisa melihat kabarnya</strong><span>Buka laporanmu di bawah ini kapan saja.</span></li>
        </ol>
      </section>

      <section className={styles.section} aria-labelledby="riwayat" id="laporanku">
        <h2 id="riwayat">Laporanmu</h2>
        {!items || items.length === 0 ? <Empty>Belum ada laporan.</Empty> : (
          <ul className={`${styles.list} ${styles.single}`}>
            {(all ? items : items.slice(0, LIMIT)).map((item) => (
              <li key={item.report_id}><Link href={`/sd/app/lapor/${item.report_id}`} className={styles.row}>
                <span className={styles.rowBody}><strong>{label(reportCategories, item.category)}</strong><small>{formatDate(item.created_at)} · {caseCode(item.case_reference)}</small><span className={styles.pill}>{label(caseStatuses, item.status)}</span></span>
                <ChevronRight className={styles.rowEnd} size={22} aria-hidden="true" />
              </Link></li>
            ))}
          </ul>
        )}
        {items && items.length > LIMIT && (all
          ? <Link href="/sd/app/lapor#laporanku" className={styles.rankMore}>Tampilkan lebih sedikit <ChevronUp size={18} aria-hidden="true" /></Link>
          : <Link href="/sd/app/lapor?lihat=semua#laporanku" className={styles.rankMore}>Lihat semua laporan <ChevronDown size={18} aria-hidden="true" /></Link>)}
      </section>
    </>
  );
}
