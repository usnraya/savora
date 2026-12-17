import { describe, expect, it } from 'vitest';
import { parseStudentCsv } from '../lib/school/csv';
import { xlsxToCsv } from '../lib/school/xlsx';

// Builds a minimal .xlsx (ZIP) in memory. method 8 entries are deflated with CompressionStream.
async function deflate(data: Uint8Array) {
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function zip(files: Record<string, string>, compress: boolean) {
  const encoder = new TextEncoder();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const nameBytes = encoder.encode(name);
    const raw = encoder.encode(text);
    const data = compress ? await deflate(raw) : raw;
    const local = new Uint8Array(30 + nameBytes.length + data.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true); lv.setUint16(8, compress ? 8 : 0, true);
    lv.setUint32(18, data.length, true); lv.setUint32(22, raw.length, true); lv.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30); local.set(data, 30 + nameBytes.length);
    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(10, compress ? 8 : 0, true);
    cv.setUint32(20, data.length, true); cv.setUint32(24, raw.length, true); cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true); central.set(nameBytes, 46);
    locals.push(local); centrals.push(central); offset += local.length;
  }
  const centralSize = centrals.reduce((n, c) => n + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, centrals.length, true); ev.setUint16(10, centrals.length, true);
  ev.setUint32(12, centralSize, true); ev.setUint32(16, offset, true);
  const all = new Uint8Array(offset + centralSize + 22);
  let at = 0;
  for (const part of [...locals, ...centrals, end]) { all.set(part, at); at += part.length; }
  return all.buffer;
}

const workbook = {
  'xl/workbook.xml': '<workbook xmlns:r="r"><sheets><sheet name="Siswa" sheetId="1" r:id="rId7"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId7" Type="ws" Target="worksheets/data.xml"/></Relationships>',
  'xl/sharedStrings.xml': '<sst><si><t>kode_siswa</t></si><si><t>nama_panggilan</t></si><si><t>jenjang</t></si><si><t>kelas</t></si><si><t>tahun_ajaran</t></si><si><t>email_sekolah</t></si>'
    + '<si><t>0017</t></si><si><r><t>Al</t></r><r><t>ya &amp; Co</t></r></si><si><t>SMP</t></si><si><t>8B</t></si><si><t>2026/2027</t></si></sst>',
  'xl/worksheets/data.xml': '<worksheet><sheetData>'
    + '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c><c r="D1" t="s"><v>3</v></c><c r="E1" t="s"><v>4</v></c><c r="F1" t="s"><v>5</v></c></row>'
    + '<row r="2"><c r="A2" t="s"><v>6</v></c><c r="B2" t="s"><v>7</v></c><c r="C2" t="s"><v>8</v></c><c r="D2" t="s"><v>9</v></c><c r="E2" t="s"><v>10</v></c></row>'
    + '<row r="3"><c r="A3" t="inlineStr"><is><t>0031</t></is></c><c r="B3" t="inlineStr"><is><t>Bima, "B"</t></is></c><c r="C3" t="inlineStr"><is><t>SMP</t></is></c><c r="D3" t="inlineStr"><is><t>8B</t></is></c><c r="E3" t="inlineStr"><is><t>2026/2027</t></is></c><c r="F3" t="inlineStr"><is><t>bima@sekolah.example</t></is></c></row>'
    + '<row r="5"/></sheetData></worksheet>',
};

describe('impor Excel (.xlsx) di peramban', () => {
  it.each([false, true])('membaca lembar pertama lewat relasi workbook (terkompresi: %s)', async (compress) => {
      const csv = await xlsxToCsv(await zip(workbook, compress));
      const parsed = parseStudentCsv(csv);
      expect(parsed.ok).toBe(true);
      if (!parsed.ok) return;
      expect(parsed.rows).toHaveLength(2);
      expect(parsed.rows[0]).toMatchObject({ kode_siswa: '0017', nama_panggilan: 'Alya & Co', email_sekolah: '' });
      expect(parsed.rows[1]).toMatchObject({ kode_siswa: '0031', nama_panggilan: 'Bima, "B"', email_sekolah: 'bima@sekolah.example' });
  });

  it('kolom terlarang di Excel tetap ditolak oleh pemeriksa yang sama', async () => {
    const files = { ...workbook, 'xl/sharedStrings.xml': workbook['xl/sharedStrings.xml'].replace('<t>email_sekolah</t>', '<t>nik</t>') };
    const parsed = parseStudentCsv(await xlsxToCsv(await zip(files, true)));
    expect(parsed.ok).toBe(false);
  });

  it('berkas yang bukan ZIP ditolak', async () => {
    await expect(xlsxToCsv(new TextEncoder().encode('bukan excel').buffer)).rejects.toThrow();
  });
});
