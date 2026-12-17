// Minimal CSV reader for the student import: UTF-8 (BOM allowed), comma or semicolon (Excel in
// Indonesian locales saves with semicolons), quoted fields with "" escapes, CRLF or LF.
export const importColumns = ['kode_siswa', 'nama_panggilan', 'jenjang', 'kelas', 'tahun_ajaran', 'email_sekolah'] as const;
export type ImportRow = Record<(typeof importColumns)[number], string>;
export type ParseResult = { ok: true; rows: ImportRow[] } | { ok: false; message: string };

function splitRecords(text: string, delimiter: string): string[][] {
  const records: string[][] = [];
  let field = '';
  let record: string[] = [];
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { field += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"' && field === '') quoted = true;
    else if (char === delimiter) { record.push(field); field = ''; }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      record.push(field);
      records.push(record);
      record = [];
      field = '';
    } else field += char;
  }
  if (field !== '' || record.length) { record.push(field); records.push(record); }
  return records.filter((r) => r.some((cell) => cell.trim() !== ''));
}

export function parseStudentCsv(input: string, maxRows = 1000): ParseResult {
  const text = input.replace(/^﻿/, '');
  if (!text.trim()) return { ok: false, message: 'Berkas kosong.' };
  const firstLine = text.split(/\r?\n/, 1)[0];
  const delimiter = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';
  const [header, ...body] = splitRecords(text, delimiter);
  const names = header.map((name) => name.trim().toLowerCase());
  const missing = importColumns.filter((column) => column !== 'email_sekolah' && !names.includes(column));
  if (missing.length) return { ok: false, message: `Kolom wajib belum ada: ${missing.join(', ')}. Gunakan judul kolom seperti pada contoh.` };
  const forbidden = names.filter((name) => /nik|alamat|tanggal_lahir|tgl_lahir|pin|sandi|password/.test(name));
  if (forbidden.length) return { ok: false, message: `Hapus kolom ${forbidden.join(', ')}. SAVORA tidak menerima NIK, alamat, tanggal lahir, PIN, atau kata sandi.` };
  if (body.length === 0) return { ok: false, message: 'Belum ada baris siswa di bawah judul kolom.' };
  if (body.length > maxRows) return { ok: false, message: `Maksimal ${maxRows} siswa per berkas. Bagi berkas menjadi beberapa bagian.` };
  const index = Object.fromEntries(importColumns.map((column) => [column, names.indexOf(column)]));
  const rows = body.map((cells) => Object.fromEntries(importColumns.map((column) => [column, index[column] >= 0 ? (cells[index[column]] ?? '').trim() : ''])) as ImportRow);
  return { ok: true, rows };
}

export const sampleCsv = [
  importColumns.join(','),
  '0017,Alya,SD,2A,2026/2027,',
  '0031,Bima,SMP,8B,2026/2027,bima@sekolah.example',
  '0042,Citra,SMA,10A,2026/2027,',
].join('\n');
