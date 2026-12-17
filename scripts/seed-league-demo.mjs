// Menambah satu akun pelajar FIKTIF per jenjang (kelas sama dengan akun demo yang ada) untuk menguji duel SAVORA League.
// Penggunaan: node scripts/seed-league-demo.mjs   -> membuat supabase/.seed-league.local.sql dan menambah kunci *_2 ke .env.demo.local
//             npx supabase db query --remote=<ref> -f supabase/.seed-league.local.sql --yes
// Kata sandi acak, tidak pernah dicetak. Akun ini tidak punya data pribadi.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes, randomUUID } from "node:crypto";

const env = readFileSync(".env.demo.local", "utf8");
if (/^DEMO_SISWA_SD_2_EMAIL=/m.test(env)) {
  console.error("Akun liga kedua sudah ada di .env.demo.local. Tidak membuat ulang.");
  process.exit(1);
}
const domain = "asg-demo.example";
const school = "72000000-0000-4000-8000-000000000001";
const accounts = [
  { key: "SISWA_SD_2", grade: 5, age: 10 },
  { key: "SISWA_SMP_2", grade: 8, age: 14 },
  { key: "SISWA_SMA_2", grade: 11, age: 16 },
].map((a) => ({ ...a, id: randomUUID(), email: `${a.key.toLowerCase().replaceAll("_", ".")}@${domain}`, password: randomBytes(15).toString("base64url") }));

const q = (s) => `'${String(s).replaceAll("'", "''")}'`;
const sql = ["begin;"];
for (const a of accounts) {
  sql.push(`insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
values ('00000000-0000-0000-0000-000000000000', ${q(a.id)}, 'authenticated', 'authenticated', ${q(a.email)}, extensions.crypt(${q(a.password)}, extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');`);
  sql.push(`insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (${q(a.id)}, ${q(a.id)}, ${q(JSON.stringify({ sub: a.id, email: a.email, email_verified: true }))}::jsonb, 'email', now(), now(), now());`);
  sql.push(`insert into private.demo_accounts (user_id, is_demo, label) values (${q(a.id)}, true, null);`);
  sql.push(`insert into private.memberships (user_id, role) values (${q(a.id)}, 'student');`);
  sql.push(`insert into private.student_profiles (user_id, birth_date, grade) values (${q(a.id)}, (current_date - interval '${a.age} years 30 days')::date, ${a.grade});`);
  sql.push(`insert into private.institution_affiliations (user_id, institution_id) values (${q(a.id)}, ${q(school)});`);
}
sql.push("commit;");
writeFileSync("supabase/.seed-league.local.sql", sql.join("\n") + "\n");
appendFileSync(".env.demo.local", "\n" + accounts.map((a) => `DEMO_${a.key}_EMAIL=${a.email}\nDEMO_${a.key}_PASSWORD=${a.password}`).join("\n") + "\n");
console.log(`Dibuat: supabase/.seed-league.local.sql dan ${accounts.length} kunci akun baru di .env.demo.local. Kata sandi tidak dicetak.`);
