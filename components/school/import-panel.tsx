'use client';

import { useActionState, useState } from 'react';
import { FileSpreadsheet, Upload } from 'lucide-react';
import { commitImport, previewImport, type ImportState } from '@/app/(workspace)/[role]/akun-siswa/actions';
import { sampleCsv } from '@/lib/school/csv';
import { xlsxToCsv } from '@/lib/school/xlsx';
import styles from './school.module.css';

const statusLabel: Record<string, string> = { baru: 'Baru', diperbarui: 'Diperbarui', tetap: 'Tetap', gagal: 'Gagal' };

// The file is read in the browser and sent as text; the server keeps no copy of the raw file.
export function ImportPanel({ school }: { school: string }) {
  const [csv, setCsv] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileError, setFileError] = useState('');
  const [preview, runPreview, previewing] = useActionState<ImportState, FormData>(previewImport, { kind: 'idle' });
  const [result, runCommit, committing] = useActionState<ImportState, FormData>(commitImport, { kind: 'idle' });
  const shown = result.kind !== 'idle' ? result : preview;
  const canCommit = preview.kind === 'preview' && (preview.counts.gagal ?? 0) === 0 && result.kind !== 'done';

  async function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setFileError('');
    setCsv('');
    if (/\.xlsx$/i.test(file.name)) {
      // Excel: only the first sheet is read, in this browser.
      if (file.size > 2_000_000) { setFileError('Berkas Excel terlalu besar (maksimal 2 MB).'); return; }
      try {
        const text = await xlsxToCsv(await file.arrayBuffer());
        if (text.length > 300_000) setFileError('Isi berkas terlalu besar (maksimal sekitar 300 KB teks).');
        else setCsv(text);
      } catch {
        setFileError('Berkas Excel tidak bisa dibaca. Simpan ulang sebagai .xlsx atau CSV UTF-8.');
      }
      return;
    }
    if (/\.xls$/i.test(file.name)) { setFileError('Format .xls lama belum didukung. Simpan sebagai .xlsx atau CSV UTF-8.'); return; }
    if (file.size > 300_000) setFileError('Berkas terlalu besar (maksimal sekitar 300 KB).');
    else setCsv(await file.text());
  }

  return (
    <div className={styles.importBox}>
      <form action={runPreview} className={styles.formGrid}>
        <input type="hidden" name="sekolah" value={school} />
        <input type="hidden" name="csv" value={csv} />
        <label className={styles.fileDrop}>
          <span className={styles.fileIcon} aria-hidden="true"><FileSpreadsheet size={22} /></span>
          <span className={styles.fileText}>
            <strong>{fileName || 'Pilih berkas Excel (.xlsx) atau CSV'}</strong>
            <small>{fileName ? 'Klik untuk mengganti berkas.' : 'Lembar pertama yang dibaca. Maksimal 2 MB.'}</small>
          </span>
          <span className={styles.fileButton} aria-hidden="true"><Upload size={15} /> {fileName ? 'Ganti' : 'Pilih berkas'}</span>
          <input className={styles.fileInput} type="file" aria-label="Berkas Excel (.xlsx) atau CSV" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={onFile} required />
        </label>
        <div className={styles.fileRules}>
          <p><strong>Kolom yang dibaca</strong></p>
          <ul className={styles.columnChips} aria-label="Kolom berkas">
            {['kode_siswa', 'nama_panggilan', 'jenjang', 'kelas', 'tahun_ajaran', 'email_sekolah (opsional)'].map((c) => <li key={c}><code>{c}</code></li>)}
          </ul>
          <ul className={styles.ruleList}>
            <li>Format kolom <code>kode_siswa</code> sebagai Teks agar angka nol di depan tidak hilang.</li>
            <li>Jangan sertakan NIK, alamat, tanggal lahir, PIN, atau kata sandi.</li>
          </ul>
        </div>
        <div className={styles.actions}>
          <button type="submit" className={styles.button} disabled={!csv || previewing}>{previewing ? 'Memeriksa…' : 'Pratinjau'}</button>
          <a className={styles.buttonQuiet} href={`data:text/csv;charset=utf-8,${encodeURIComponent(sampleCsv)}`} download="contoh-impor-savora.csv">Unduh contoh CSV</a>
        </div>
        {fileName && fileError && <p className={styles.formError} role="alert">{fileError}</p>}
      </form>

      {shown.kind === 'error' && <p className={styles.formError} role="alert">{shown.message}</p>}
      {(shown.kind === 'preview' || shown.kind === 'done') && (
        <section aria-labelledby="hasil-impor" className={styles.previewBox}>
          <h3 id="hasil-impor">{shown.kind === 'done' ? 'Impor tersimpan' : 'Pratinjau, belum disimpan'}</h3>
          <ul className={styles.countList}>
            {Object.entries(statusLabel).map(([key, label]) => <li key={key}><strong>{shown.counts[key] ?? 0}</strong> {label.toLowerCase()}</li>)}
          </ul>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead><tr><th scope="col">Baris</th><th scope="col">Kode siswa</th><th scope="col">Hasil</th><th scope="col">Keterangan</th></tr></thead>
              <tbody>
                {shown.rows.map((row) => (
                  <tr key={row.baris}><td>{row.baris}</td><td>{row.kode || '—'}</td><td><span className={`${styles.badge} ${row.status === 'gagal' ? styles.badgeWarn : ''}`}>{statusLabel[row.status] ?? row.status}</span></td><td>{row.pesan}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          {canCommit && (
            <form action={runCommit} className={styles.formGrid}>
              <input type="hidden" name="sekolah" value={school} />
              <input type="hidden" name="csv" value={csv} />
              <label className={styles.checkRow}>
                <input type="checkbox" name="persetujuan" value="ya" />
                <span>Proses persetujuan pemrosesan data untuk siswa baru di berkas ini sudah diselesaikan sekolah. Jika belum dicentang, akun disiapkan tetapi aktivasi ditahan sampai persetujuan dicatat.</span>
              </label>
              <button type="submit" className={styles.button} disabled={committing}>{committing ? 'Menyimpan…' : 'Konfirmasi dan simpan'}</button>
            </form>
          )}
          {preview.kind === 'preview' && (preview.counts.gagal ?? 0) > 0 && <p className={styles.formError}>Perbaiki baris yang gagal di berkas, lalu pratinjau ulang. Tidak ada yang disimpan.</p>}
          {shown.kind === 'done' && <p className={styles.hint}>Impor ulang berkas yang sama tidak membuat akun ganda. Siswa yang tidak ada di berkas tidak dikeluarkan otomatis.</p>}
        </section>
      )}
    </div>
  );
}
