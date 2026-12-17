import Link from 'next/link';
import { GovUpdateForm } from './gov-update-form';
import type { GovReferral, GovTriage } from './protect-data';
import { caseStatuses, formatDate, label, reportCategories, riskLevels, caseCode } from '@/lib/protection/labels';
import { authedClient, call, guard } from '@/lib/protection/rpc';
import { OfficerPicker, type OfficerOption } from '@/components/protection/officer-picker';
import { assignOfficer } from '@/app/kasus-actions';
import { ProtectSnapshot } from './protect-snapshot';
import styles from './government.module.css';

type Tab = 'all' | 'new' | 'unassigned' | 'assigned';
const allowed = ['all', 'new', 'unassigned', 'assigned'] as const;
const tab = (value: string | undefined): Tab => allowed.includes(value as Tab) ? value as Tab : 'all';

export async function ProtectCases({ searchParams }: { searchParams: Promise<{ tab?: string; ref?: string }> }) {
  const sp = await searchParams;
  const activeTab = tab(sp.tab);
  const supabase = await authedClient(false);
  const [mineResult, triageResult] = await Promise.all([
    call<GovReferral[]>(supabase, 'gov_referrals'),
    call<GovTriage[]>(supabase, 'gov_unassigned_referrals'),
  ]);
  const mine = guard(mineResult);
  const triage = triageResult.ok ? triageResult.data : null;
  const triagePickers = new Map<string, OfficerOption[] | null>(await Promise.all((triage ?? []).map(async (item) => {
    const result = await call<OfficerOption[]>(supabase, 'gov_eligible_officers', { p_referral_id: item.referral_id });
    return [item.referral_id, result.ok ? result.data : null] as const;
  })));
  const filtered = (mine ?? []).filter((item) => activeTab !== 'new' || item.status === 'referred');
  const selected = sp.ref ? mine?.find((item) => item.referral_id === sp.ref) : undefined;
  const tabs: { id: Tab; label: string; count?: number | null }[] = [
    { id: 'all', label: 'Semua', count: mine?.length ?? null },
    { id: 'assigned', label: 'Ditugaskan', count: mine?.length ?? null },
    { id: 'new', label: 'Baru / dirujuk', count: mine?.filter((item) => item.status === 'referred').length ?? null },
    ...(triage ? [{ id: 'unassigned' as const, label: 'Belum ditugaskan', count: triage.length }] : []),
  ];
  return (
    <>
      <p className={styles.eyebrow}>MANAJEMEN KASUS · SIMULASI</p><h1 className={styles.title}>Inbox dan rujukan</h1>
      <p className={styles.intro}>Petugas hanya melihat rujukan yang ditugaskan kepada dirinya. Supervisor juga dapat melihat daftar triase ringkas yang belum ditugaskan.</p>
      <p className={styles.notice}>Tidak ada data anak nyata, koneksi lembaga, atau tindakan darurat. Klasifikasi dan prioritas ditetapkan manusia. Jangan masukkan data pribadi.</p>
      <nav aria-label="Filter inbox" className={styles.filters}>
        {tabs.map((item) => <Link key={item.id} href={item.id === 'all' ? '/pemerintah/kasus' : `/pemerintah/kasus?tab=${item.id}`} aria-current={item.id === activeTab ? 'page' : undefined} className={item.id === activeTab ? styles.filterActive : styles.filter}>{item.label}{item.count !== null && item.count !== undefined ? ` (${item.count})` : ''}</Link>)}
      </nav>
      {(activeTab === 'all' || activeTab === 'assigned' || activeTab === 'new') && (
        <section className={styles.panel} style={{ marginTop: 14 }} aria-labelledby="daftar-rujukan">
          <div className={styles.panelHead}><h2 id="daftar-rujukan">Rujukan yang ditugaskan kepadamu</h2><span className={styles.badge}>Tanpa identitas pelapor</span></div>
          {mine === null ? <p className={styles.empty} role="alert">Rujukan belum dapat dimuat ({mineResult.ok ? 'coba lagi' : mineResult.reason}).</p> : filtered.length === 0 ? <p className={styles.empty}>Belum ada rujukan sesuai pilihan ini.</p> : (
            <div className={styles.tableWrap}><table className={styles.table}><caption className="sr-only">Rujukan yang ditugaskan kepada akun</caption>
              <thead><tr><th scope="col">ID rujukan</th><th scope="col">Kategori</th><th scope="col">Klasifikasi</th><th scope="col">Prioritas</th><th scope="col">Diterima</th><th scope="col">Status</th><th scope="col">Tindakan</th></tr></thead>
              <tbody>{filtered.map((item) => <tr key={item.referral_id}>
                <td>{caseCode(item.case_reference)}</td><td>{label(reportCategories, item.category)}</td><td>{label(riskLevels, item.risk_level)}</td>
                <td>{item.needs_immediate_help ? <span className={`${styles.badge} ${styles.danger}`}>Butuh segera</span> : <span className={styles.badge}>Belum ditetapkan</span>}</td>
                <td>{formatDate(item.referred_at)}</td><td>{label(caseStatuses, item.status)}</td><td><Link href={`/pemerintah/kasus?ref=${item.referral_id}`}>Lihat detail</Link></td>
              </tr>)}</tbody>
            </table></div>
          )}
        </section>
      )}
      {activeTab === 'unassigned' && triage && (
        <section className={styles.panel} id="triase" style={{ marginTop: 14 }} aria-labelledby="triase-title">
          <div className={styles.panelHead}><h2 id="triase-title">Triase rujukan yang belum ditugaskan</h2><span className={styles.badge}>Supervisor saja</span></div>
          <p className={styles.panelNote}>Daftar sengaja tidak memuat isi laporan, nama pelapor, sekolah, atau institusi. Petugas yang berkonflik tidak ditawarkan.</p>
          {triage.length === 0 ? <p className={styles.empty}>Tidak ada rujukan yang menunggu penugasan.</p> : <ul className={styles.list}>{triage.map((item) => <li key={item.referral_id}>
            <strong>{caseCode(item.case_reference)}</strong> · {label(reportCategories, item.category)} · {label(riskLevels, item.risk_level)} · {label(caseStatuses, item.status)}
            {item.needs_immediate_help && <span className={`${styles.badge} ${styles.danger}`}>Butuh bantuan segera</span>}
            <small>Diterima {formatDate(item.referred_at)}</small>
            <form action={assignOfficer} className={styles.form}><input type="hidden" name="area" value="pemerintah" /><input type="hidden" name="id" value={item.referral_id} />
              <OfficerPicker id={item.referral_id} options={triagePickers.get(item.referral_id) ?? null} />
              <button type="submit" className={styles.button}>Tugaskan petugas</button>
            </form>
          </li>)}</ul>}
        </section>
      )}
      {selected && (
        <section className={`${styles.panel} ${styles.section}`} aria-labelledby="detail">
          <div className={styles.panelHead}><div><p className={styles.eyebrow}>DETAIL RUJUKAN</p><h2 id="detail">{caseCode(selected.case_reference)}</h2></div><Link className={styles.link} href="/pemerintah/kasus">Tutup detail</Link></div>
          <dl className={styles.detailGrid}>
            <dt>Kategori</dt><dd>{label(reportCategories, selected.category)}</dd><dt>Prioritas awal</dt><dd>{selected.needs_immediate_help ? 'Sinyal perlu bantuan segera' : 'Tidak ditandai segera'}</dd>
            <dt>Klasifikasi manusia</dt><dd>{label(riskLevels, selected.risk_level)}</dd><dt>Status</dt><dd>{label(caseStatuses, selected.status)}</dd>
            <dt>Rujukan diterima</dt><dd>{formatDate(selected.referred_at)}</dd><dt>Alasan rujukan</dt><dd>{selected.reason}</dd><dt>Ringkasan laporan</dt><dd>{selected.description}</dd>
          </dl>
          <div className={styles.notice}>Identitas pelapor dan institusi asal tidak ditampilkan pada tampilan ini. Isi laporan tetap sensitif; gunakan hanya dalam simulasi fiktif.</div>
          <GovUpdateForm referral={selected} />
        </section>
      )}
      {activeTab === 'unassigned' && !triage && <p className={styles.empty}>Triase hanya tersedia bagi supervisor.</p>}
      {mine && (activeTab === 'all' || activeTab === 'assigned') && <div style={{ marginTop: 14 }}><ProtectSnapshot rows={filtered} /></div>}
    </>
  );
}
