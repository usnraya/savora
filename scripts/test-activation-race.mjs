// Concurrency check: two Google accounts claim the SAME activation code at the same time.
// Runs two real database sessions in parallel against the demo project. Both transactions end
// with ROLLBACK, so nothing is stored (no identity, no used code, no audit row).
//
// Session A claims first and holds the invitation row lock for a few seconds.
// Session B tries the same code while A is still open and must WAIT (row lock), not proceed.
// With a short lock_timeout, B fails with "lock timeout" — proof that two claims cannot run
// side by side. The sequential rule (a used code is refused) is covered in supabase/tests.
//
// Usage: node scripts/test-activation-race.mjs [project-ref]
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ref = process.argv[2] ?? 'kfxriqzmdwosqzdynkax';

// Picks one open activation code of an SMP/SMA account inside the transaction; prints only ok/reason.
const claim = (subject) => `
  select public.svc_claim_google_activation(
    (select i.code_hash from private.invitations i
       join private.student_memberships m on m.account_id = i.account_id and m.level in ('smp', 'sma')
      where i.purpose = 'activation' and i.used_at is null and i.revoked_at is null and i.expires_at > now()
      order by i.created_at limit 1),
    'https://accounts.google.com', '${subject}', 'personal', 'uji-balapan@example.com', true, null) ->> 'reason' as alasan`;

const sessionA = `begin; ${claim('uji-balapan-a')}; select pg_sleep(12); rollback;`;
const sessionB = `begin; set local lock_timeout = '2s'; select pg_sleep(5); ${claim('uji-balapan-b')}; rollback;`;

const dir = mkdtempSync(join(tmpdir(), 'savora-race-'));

function run(name, sql) {
  const file = join(dir, `${name}.sql`);
  writeFileSync(file, sql);
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(`npx supabase db query --remote=${ref} -f "${file}" --yes`, { shell: true });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    child.on('close', (code) => resolve({ name, code, out, ms: Date.now() - started }));
  });
}

const [a, b] = await Promise.all([run('A', sessionA), run('B', sessionB)]);
rmSync(dir, { recursive: true, force: true });
const blocked = /lock timeout|55P03|lock_not_available/i.test(b.out);
const noCode = /"alasan": null/.test(a.out) === false && /invalid_code/.test(a.out) && /invalid_code/.test(b.out);

console.log(`Sesi A selesai dalam ${Math.round(a.ms / 1000)} dtk (kode keluar ${a.code}).`);
console.log(`Sesi B selesai dalam ${Math.round(b.ms / 1000)} dtk (kode keluar ${b.code}).`);
if (noCode) {
  console.log('TIDAK DIUJI: tidak ada kode aktivasi SMP/SMA yang masih terbuka di database ini.');
  process.exit(2);
}
if (blocked) {
  console.log('LULUS: klaim kedua harus menunggu kunci baris dari klaim pertama dan tidak berjalan bersamaan.');
  process.exit(0);
}
console.log('GAGAL: klaim kedua tidak tertahan oleh klaim pertama.');
console.log(b.out.split('\n').filter((line) => /error|alasan|ERROR/i.test(line)).slice(0, 5).join('\n'));
process.exit(1);
