// Seeds fictional SAVORA v2 schools, students, policies and one-time codes into the DEMO project.
// Writes plain codes only to supabase/.demo-codes.local.txt (gitignored); the database stores hashes.
import { createHash, randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code = () => Array.from(randomBytes(12), (b) => alphabet[b % alphabet.length]).join('');
const hash = (v) => createHash('sha256').update(v, 'utf8').digest('hex');
const show = (c) => c.match(/.{4}/g).join('-');

const S = { smp: 'a1000000-0000-4000-8000-000000000001', sma: 'a1000000-0000-4000-8000-000000000002', sd: 'a1000000-0000-4000-8000-000000000003' };
const C = { smp: 'a2000000-0000-4000-8000-000000000001', sma: 'a2000000-0000-4000-8000-000000000002', sd: 'a2000000-0000-4000-8000-000000000003' };
const students = [
  { id: 'a3000000-0000-4000-8000-000000000001', u: 'bima031', n: 'Bima', lvl: 'smp', code: '0031', note: 'SMP · Google pribadi (Gmail) diizinkan', google: true },
  { id: 'a3000000-0000-4000-8000-000000000002', u: 'dewi050', n: 'Dewi', lvl: 'smp', code: '0050', note: 'SMP · aktivasi nama pengguna + kata sandi' },
  { id: 'a3000000-0000-4000-8000-000000000003', u: 'citra042', n: 'Citra', lvl: 'sma', code: '0042', note: 'SMA · Google sekolah (domain sekolah.example; ubah ke domain Workspace uji Anda)', email: 'citra@sekolah.example' },
  { id: 'a3000000-0000-4000-8000-000000000004', u: 'eka061', n: 'Eka', lvl: 'sma', code: '0061', note: 'SMA · aktivasi nama pengguna + kata sandi' },
  { id: 'a3000000-0000-4000-8000-000000000005', u: 'alya017', n: 'Alya', lvl: 'sd', code: '0017', note: 'SD · aktivasi bersama pendamping + PIN', card: true },
  { id: 'a3000000-0000-4000-8000-000000000006', u: 'raka018', n: 'Raka', lvl: 'sd', code: '0018', note: 'SD · adik Alya, HP keluarga yang sama' },
];
const q = (v) => (v == null ? 'null' : `'${String(v).replace(/'/g, "''")}'`);

const lines = ['SAVORA v2 — kode demo FIKTIF untuk proyek demo savora. Jangan dibagikan. Berlaku 30 hari.', ''];
let sql = `begin;
insert into private.schools (id, name, institution_ref, status) values
  (${q(S.smp)}, 'SMP Fiktif Mentari', 'DEMO-SMP-01', 'verified'),
  (${q(S.sma)}, 'SMA Fiktif Samudra', 'DEMO-SMA-01', 'verified'),
  (${q(S.sd)}, 'SD Fiktif Pelangi', 'DEMO-SD-01', 'verified')
on conflict (id) do nothing;
insert into private.school_classes (id, school_id, level, name, academic_year) values
  (${q(C.smp)}, ${q(S.smp)}, 'smp', '8B', '2026/2027'),
  (${q(C.sma)}, ${q(S.sma)}, 'sma', '10A', '2026/2027'),
  (${q(C.sd)}, ${q(S.sd)}, 'sd', '2A', '2026/2027')
on conflict (id) do nothing;
insert into private.login_policies (school_id, level, allow_personal_google, allow_institution_google, institution_domains)
select ${q(S.smp)}, 'smp', true, false, '{}' where not exists (select 1 from private.login_policies where school_id = ${q(S.smp)});
insert into private.login_policies (school_id, level, allow_personal_google, allow_institution_google, institution_domains)
select ${q(S.sma)}, 'sma', false, true, '{sekolah.example}' where not exists (select 1 from private.login_policies where school_id = ${q(S.sma)});
`;
for (const s of students) {
  const activation = code();
  sql += `
insert into private.accounts (id, username, display_name) values (${q(s.id)}, ${q(s.u)}, ${q(s.n)}) on conflict (id) do nothing;
insert into private.school_students (school_id, local_code, account_id, nickname, school_email)
  values (${q(S[s.lvl])}, ${q(s.code)}, ${q(s.id)}, ${q(s.n)}, ${q(s.email)}) on conflict (school_id, local_code) do nothing;
insert into private.student_memberships (account_id, school_id, class_id, level, starts_on)
  select ${q(s.id)}, ${q(S[s.lvl])}, ${q(C[s.lvl])}, ${q(s.lvl)}, '2026-07-13'
  where not exists (select 1 from private.student_memberships where account_id = ${q(s.id)});
insert into private.consents (account_id, scope, version, status)
  select ${q(s.id)}, 'student_data', 'demo-v1', 'granted'
  where not exists (select 1 from private.consents where account_id = ${q(s.id)} and scope = 'student_data');
${s.google ? `insert into private.consents (account_id, scope, version, status)
  select ${q(s.id)}, 'personal_google', 'demo-v1', 'granted'
  where not exists (select 1 from private.consents where account_id = ${q(s.id)} and scope = 'personal_google');` : ''}
update private.invitations set revoked_at = now() where account_id = ${q(s.id)} and purpose = 'activation' and used_at is null and revoked_at is null;
insert into private.invitations (account_id, school_id, purpose, code_hash, expires_at)
  select ${q(s.id)}, ${q(S[s.lvl])}, 'activation', ${q(hash(activation))}, now() + interval '30 days'
  where exists (select 1 from private.accounts where id = ${q(s.id)} and status = 'provisioned');
`;
  lines.push(`${s.u} (${s.n}) — ${s.note}`, `  Kode aktivasi: ${show(activation)}`);
  if (s.card) {
    const token = randomBytes(24).toString('base64url');
    sql += `insert into private.student_cards (account_id, token_hash)
  select ${q(s.id)}, ${q(hash(token))} where not exists (select 1 from private.student_cards where account_id = ${q(s.id)} and revoked_at is null);
`;
    lines.push(`  Isi QR kartu: savora-kartu:${token}`);
  }
  lines.push('');
}
sql += `
select count(*) as siswa_demo from private.accounts where id::text like 'a3000000-%';
commit;
`;
lines.push('Kode untuk akun yang sudah aktif tidak dibuat ulang. Jalankan ulang skrip ini untuk mengganti kode yang belum terpakai.');
writeFileSync('supabase/.seed-v2.local.sql', sql);
writeFileSync('supabase/.demo-codes.local.txt', lines.join('\n') + '\n');
console.log('Wrote supabase/.seed-v2.local.sql and supabase/.demo-codes.local.txt');
