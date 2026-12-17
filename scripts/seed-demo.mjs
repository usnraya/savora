// Membuat akun FIKTIF untuk proyek Supabase demo. Hasilnya: SQL sementara + .env.demo.local (kata sandi acak, di-ignore git).
// Penggunaan: node scripts/seed-demo.mjs          -> hanya membuat berkas, tidak menyentuh database
//             npx supabase db query --remote=<ref> -f supabase/.seed-demo.local.sql --yes
import { existsSync, writeFileSync } from "node:fs";
import { randomBytes, randomUUID } from "node:crypto";

if (existsSync(".env.demo.local")) {
  console.error(".env.demo.local sudah ada. Hapus manual bila ingin membuat ulang akun (kata sandi lama tidak akan cocok).");
  process.exit(1);
}

const domain = "asg-demo.example";
const school = "72000000-0000-4000-8000-000000000001";
const accounts = [
  { key: "SISWA_SMP", role: "student", grade: 8, age: 14, affiliated: true },
  { key: "SISWA_SMA", role: "student", grade: 11, age: 16, affiliated: true },
  { key: "SISWA_SD", role: "student", grade: 5, age: 10, affiliated: true },
  { key: "MODERATOR", role: "moderator" },
  { key: "PENERIMA", role: "intake" },
  { key: "GURU_BK", role: "school", affiliated: true, label: "Guru BK Demo" },
  { key: "INDEPENDEN", role: "independent", label: "Petugas Independen Demo" },
  { key: "PEMERINTAH_SUPERVISOR", role: "government", supervisor: true, label: "Supervisor Pemerintah Demo" },
  { key: "PEMERINTAH_PETUGAS", role: "government", supervisor: false, label: "Petugas Pemerintah Demo" },
].map((a) => ({ ...a, id: randomUUID(), email: `${a.key.toLowerCase().replaceAll("_", ".")}@${domain}`, password: randomBytes(15).toString("base64url") }));

const q = (s) => `'${s.replaceAll("'", "''")}'`;
const sql = [];
sql.push("begin;");
sql.push(`insert into private.institutions (id) values (${q(school)}) on conflict do nothing;`);
for (const a of accounts) {
  sql.push(`insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
values ('00000000-0000-0000-0000-000000000000', ${q(a.id)}, 'authenticated', 'authenticated', ${q(a.email)}, extensions.crypt(${q(a.password)}, extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');`);
  sql.push(`insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (${q(a.id)}, ${q(a.id)}, ${q(JSON.stringify({ sub: a.id, email: a.email, email_verified: true }))}::jsonb, 'email', now(), now(), now());`);
  sql.push(`insert into private.demo_accounts (user_id, is_demo, label) values (${q(a.id)}, true, ${a.label ? q(a.label) : "null"});`);
  if (a.role === "government") {
    sql.push(`insert into private.government_memberships (user_id) values (${q(a.id)});`);
    sql.push(`insert into private.government_roles (user_id, is_supervisor) values (${q(a.id)}, ${a.supervisor});`);
  } else {
    sql.push(`insert into private.memberships (user_id, role) values (${q(a.id)}, ${q(a.role)});`);
  }
  if (a.role === "student") sql.push(`insert into private.student_profiles (user_id, birth_date, grade) values (${q(a.id)}, (current_date - interval '${a.age} years 30 days')::date, ${a.grade});`);
  if (a.affiliated) sql.push(`insert into private.institution_affiliations (user_id, institution_id) values (${q(a.id)}, ${q(school)});`);
}
// demo_mode tetap 'false' di sini; operator menyalakannya terpisah setelah akun diperiksa.
sql.push("commit;");

writeFileSync("supabase/.seed-demo.local.sql", sql.join("\n") + "\n");
writeFileSync(".env.demo.local", accounts.map((a) => `DEMO_${a.key}_EMAIL=${a.email}\nDEMO_${a.key}_PASSWORD=${a.password}`).join("\n") + "\n");
console.log(`Dibuat: supabase/.seed-demo.local.sql dan .env.demo.local (${accounts.length} akun fiktif). Kata sandi tidak dicetak.`);
