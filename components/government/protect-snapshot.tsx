'use client';

import { useRef } from 'react';
import { Download } from 'lucide-react';
import type { GovReferral, GovTriage } from './protect-data';
import { caseStatuses, formatDate, label, reportCategories, riskLevels, caseCode } from '@/lib/protection/labels';
import styles from './government.module.css';

type Row = Pick<GovReferral, 'case_reference' | 'category' | 'needs_immediate_help' | 'status' | 'risk_level' | 'referred_at'>;
type TriageRow = Pick<GovTriage, 'case_reference' | 'category' | 'needs_immediate_help' | 'status' | 'risk_level' | 'referred_at'>;

// Exports only the rows the database already returned for this user; no identities or hidden source fields.
export function ProtectSnapshot({ rows }: { rows: Row[] | TriageRow[] }) {
  const ref = useRef<HTMLDivElement>(null);
  function download() {
    if (!ref.current) return;
    const table = ref.current.querySelector('table');
    if (!table) return;
    const csv = [...table.querySelectorAll('tr')].map((tr) => [...tr.children].map((cell) => `"${(cell.textContent ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'savora-protect-simulasi.csv'; a.click(); URL.revokeObjectURL(url);
  }
  return (
    <section className={styles.panel} aria-labelledby="snapshot">
      <div className={styles.panelHead}><h2 id="snapshot">Snapshot terbatas</h2><button type="button" className={styles.buttonQuiet} onClick={download}><Download size={14} aria-hidden="true" /> Unduh CSV</button></div>
      <p className={styles.panelNote}>Hanya metadata rujukan yang sudah dapat diakses akun ini; tanpa uraian bebas, identitas, institusi asal, catatan internal, atau kontak. File bertanda simulasi.</p>
      <div ref={ref} className={styles.tableWrap}><table className={styles.table}><caption className="sr-only">Metadata rujukan demo yang dapat diakses akun</caption>
        <thead><tr><th scope="col">Referensi</th><th scope="col">Kategori</th><th scope="col">Sinyal segera</th><th scope="col">Status</th><th scope="col">Klasifikasi manusia</th><th scope="col">Tanggal rujukan</th></tr></thead>
        <tbody>{rows.map((row, index) => <tr key={`${caseCode(row.case_reference)}-${index}`}><td>{caseCode(row.case_reference)}</td><td>{label(reportCategories, row.category)}</td><td>{row.needs_immediate_help ? 'Ditandai' : 'Tidak ditandai'}</td><td>{label(caseStatuses, row.status)}</td><td>{label(riskLevels, row.risk_level)}</td><td>{formatDate(row.referred_at)}</td></tr>)}</tbody>
      </table></div>
    </section>
  );
}
