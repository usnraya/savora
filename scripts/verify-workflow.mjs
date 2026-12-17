// Menjalankan alur Fase 2 lewat API Supabase dengan akun demo fiktif (butuh .env.local, .env.demo.local, demo_mode = true).
// Fase "a": laporan -> penerimaan -> penugasan lewat aplikasi. Fase "b": sekolah -> rujukan. Fase "c": pemerintah -> pelajar.
import { createClient } from "@supabase/supabase-js";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

process.loadEnvFile(".env.local");
process.loadEnvFile(".env.demo.local");
const phase = process.argv[2];
const stateFile = ".verify.local.json";

async function as(name) {
  const c = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { error } = await c.auth.signInWithPassword({ email: process.env[`DEMO_${name}_EMAIL`], password: process.env[`DEMO_${name}_PASSWORD`] });
  assert.equal(error, null, `login ${name}`);
  return c;
}
const ok = async (p, what) => { const r = await p; assert.equal(r.error, null, `${what}: ${r.error?.message}`); return r.data; };
const denied = async (p, what) => { const r = await p; assert.ok(r.error, `${what}: harus ditolak`); assert.ok(["42501", "22023", "23505"].includes(r.error.code), `${what}: kode ${r.error.code} ${r.error.message}`); };
const step = (s) => console.log("ok  ", s);

if (phase === "a") {
  const smp = await as("SISWA_SMP"), sma = await as("SISWA_SMA"), sd = await as("SISWA_SD"), mod = await as("MODERATOR"), intake = await as("PENERIMA");

  // Safe Space
  await denied(sd.rpc("submit_story", { p_category: "bullying", p_body: "Cerita fiktif" }), "SD menulis cerita");
  const storyId = await ok(smp.rpc("submit_story", { p_category: "bullying", p_body: "Cerita fiktif tentang ejekan di kelas (data demonstrasi)." }), "kirim cerita");
  assert.ok(!(await ok(sma.rpc("list_published_stories"), "daftar")).some((x) => x.id === storyId), "belum terbit");
  await denied(smp.rpc("moderate_story", { p_story_id: storyId, p_decision: "publish", p_student_message: null }), "pelajar memoderasi");
  const q = await ok(mod.rpc("moderation_queue"), "antrean");
  assert.ok(q.some((i) => i.item_id === storyId));
  assert.ok(!("author_id" in q[0]), "antrean tanpa penulis");
  await ok(mod.rpc("moderate_story", { p_story_id: storyId, p_decision: "publish", p_student_message: null }), "terbitkan");
  const list = await ok(sma.rpc("list_published_stories"), "daftar terbit");
  assert.deepEqual(Object.keys(list[0]).sort(), ["alias", "body", "category", "id", "published_at"]);
  await ok(sma.rpc("add_story_support", { p_story_id: storyId, p_support: "kamu_tidak_sendiri" }), "dukungan");
  step("Safe Space: kirim, moderasi, terbit, dukungan tanpa hitungan");

  // Laporan
  const rep = await ok(smp.rpc("submit_report", { p_category: "intimidasi", p_description: "Laporan fiktif untuk demonstrasi.", p_needs_immediate_help: false, p_contact_preference: "aplikasi_saja" }), "kirim laporan");
  const { report_id, case_reference } = rep[0];
  assert.match(case_reference, /^ASG-DEMO-\d{6}$/);
  const mine = await ok(smp.rpc("my_reports"), "laporanku");
  assert.deepEqual(Object.keys(mine[0]).sort(), ["case_reference", "category", "created_at", "report_id", "status", "updated_at"]);
  assert.equal((await ok(sma.rpc("my_reports"), "laporan orang lain")).length, 0);
  assert.equal((await ok(sma.rpc("my_case_timeline", { p_report_id: report_id }), "linimasa orang lain")).length, 0);
  const iq = await ok(intake.rpc("intake_queue"), "antrean penerimaan");
  const row = iq.find((r) => r.case_reference === case_reference);
  assert.ok(row && !("reporter_id" in row));
  await denied(smp.rpc("intake_queue"), "pelajar membuka antrean penerimaan");
  await ok(intake.rpc("intake_review", { p_case_id: row.case_id, p_route: "school", p_internal_reason: "Tidak melibatkan staf sekolah" }), "tentukan jalur");
  step(`Laporan ${case_reference}: terkirim, diterima penerima, jalur sekolah`);

  // Penugasan lewat aplikasi (migrasi 6): hanya petugas yang memenuhi syarat yang muncul.
  const bk = await as("GURU_BK"), ind = await as("INDEPENDEN"), off = await as("PEMERINTAH_PETUGAS");
  const eligible = await ok(intake.rpc("intake_eligible_officers", { p_case_id: row.case_id }), "petugas yang memenuhi syarat");
  assert.deepEqual(eligible.map((o) => o.label), ["Guru BK Demo"], "hanya guru BK sekolah yang sama");
  assert.deepEqual(Object.keys(eligible[0]).sort(), ["is_current", "label", "officer_id"]);
  await denied(smp.rpc("intake_eligible_officers", { p_case_id: row.case_id }), "pelajar melihat daftar petugas");
  await denied(bk.rpc("intake_assign_case", { p_case_id: row.case_id, p_officer: eligible[0].officer_id }), "guru BK menugaskan sendiri");
  const indId = (await ind.auth.getUser()).data.user.id;
  const offId = (await off.auth.getUser()).data.user.id;
  await denied(intake.rpc("intake_assign_case", { p_case_id: row.case_id, p_officer: indId }), "independen ke kasus sekolah");
  await denied(intake.rpc("intake_assign_case", { p_case_id: row.case_id, p_officer: offId }), "petugas pemerintah ke kasus sekolah");
  await denied(intake.rpc("intake_assign_case", { p_case_id: row.case_id, p_officer: (await smp.auth.getUser()).data.user.id }), "pelapor sebagai petugas");
  await ok(intake.rpc("intake_assign_case", { p_case_id: row.case_id, p_officer: eligible[0].officer_id }), "tugaskan guru BK");
  const after = await ok(intake.rpc("intake_eligible_officers", { p_case_id: row.case_id }), "daftar setelah ditugaskan");
  assert.equal(after[0].is_current, true);
  assert.equal((await ok(bk.rpc("school_cases"), "kasus guru BK")).some((c) => c.case_reference === case_reference), true);
  assert.equal((await ok(ind.rpc("independent_cases"), "independen tetap kosong")).length, 0);
  writeFileSync(stateFile, JSON.stringify({ caseId: row.case_id, reportId: report_id, reference: case_reference }));
  step("Penugasan lewat aplikasi: daftar tersaring, penolakan lintas peran, guru BK menerima kasus");
}

if (phase === "b" || phase === "c") {
  assert.ok(existsSync(stateFile), "jalankan fase a dulu");
  const { caseId, reportId, reference } = JSON.parse(readFileSync(stateFile, "utf8"));
  const smp = await as("SISWA_SMP"), bk = await as("GURU_BK"), sup = await as("PEMERINTAH_SUPERVISOR"), off = await as("PEMERINTAH_PETUGAS");
  const mod = await as("MODERATOR"), ind = await as("INDEPENDEN"), sd = await as("SISWA_SD");

  if (phase === "b") {
  assert.ok((await ok(bk.rpc("school_cases"), "kasus sekolah")).some((c) => c.case_id === caseId));
  await denied(mod.rpc("school_cases"), "moderator membuka kasus sekolah");
  await denied(smp.rpc("school_cases"), "pelajar membuka kasus sekolah");
  assert.equal((await ok(ind.rpc("independent_cases"), "independen")).length, 0);
  await denied(ind.rpc("school_cases"), "independen membuka kasus sekolah");
  await ok(bk.rpc("school_update_case", { p_case_id: caseId, p_status: "under_assessment", p_internal_reason: "RAHASIA penilaian awal", p_student_update: "Laporanmu sedang dinilai." }), "dinilai");
  await denied(bk.rpc("set_case_risk", { p_case_id: caseId, p_risk: "pending_assessment", p_reason: "otomatis" }), "risiko otomatis");
  await ok(bk.rpc("set_case_risk", { p_case_id: caseId, p_risk: "medium", p_reason: "Penilaian manusia demonstrasi" }), "risiko manual");
  await ok(bk.rpc("add_case_internal_note", { p_case_id: caseId, p_note: "RAHASIA catatan internal" }), "catatan internal");
  await denied(bk.rpc("school_update_case", { p_case_id: caseId, p_status: "closed", p_internal_reason: "", p_student_update: null }), "tutup tanpa alasan");
  await denied(bk.rpc("school_update_case", { p_case_id: caseId, p_status: "follow_up", p_internal_reason: "x", p_student_update: null }), "lompat status");
  await ok(bk.rpc("refer_case", { p_case_id: caseId, p_reason: "Perlu penanganan lanjutan (simulasi)." }), "rujuk");
  await denied(bk.rpc("refer_case", { p_case_id: caseId, p_reason: "Perlu penanganan lanjutan (simulasi)." }), "rujuk dua kali");
  step("Sekolah: nilai, risiko manual, catatan, rujukan, penolakan transisi tidak sah");
  }
  if (phase === "c") {

  await denied(off.rpc("gov_unassigned_referrals"), "petugas membuka triase");
  const triage = await ok(sup.rpc("gov_unassigned_referrals"), "triase");
  const item = triage.find((t) => t.case_reference === reference);
  assert.ok(item, "rujukan ada di triase");
  assert.ok(!("description" in item), "triase tanpa isi laporan");
  assert.ok(!(await ok(off.rpc("gov_referrals"), "rujukan petugas")).some((g) => g.case_reference === reference), "belum ditugaskan");
  const { data: u } = await off.auth.getUser();
  const officers = await ok(sup.rpc("gov_eligible_officers", { p_referral_id: item.referral_id }), "petugas pemerintah yang memenuhi syarat");
  assert.ok(officers.some((o) => o.officer_id === u.user.id), "petugas pemerintah ada di daftar");
  assert.ok(officers.every((o) => Object.keys(o).sort().join() === "is_current,label,officer_id"));
  await denied(off.rpc("gov_eligible_officers", { p_referral_id: item.referral_id }), "petugas membuka daftar supervisor");
  await ok(sup.rpc("government_assign_officer", { p_referral_id: item.referral_id, p_officer: u.user.id }), "tugaskan");
  const mineGov = (await ok(off.rpc("gov_referrals"), "rujukan ditugaskan")).filter((g) => g.case_reference === reference);
  assert.equal(mineGov.length, 1);
  await ok(off.rpc("gov_request_info", { p_referral_id: mineGov[0].referral_id, p_message: "Mohon tambahan informasi jika kamu nyaman." }), "minta info");
  await ok(off.rpc("gov_update_case", { p_referral_id: mineGov[0].referral_id, p_status: "in_progress", p_internal_reason: "RAHASIA mulai", p_student_update: "Kasusmu sedang ditangani." }), "gov update");
  const stats = await ok(sup.rpc("gov_aggregate_stats"), "statistik");
  assert.ok(stats.every((s) => s.total === null || s.total >= 5), "kelompok kecil disembunyikan");
  step("Pemerintah: triase supervisor, penugasan, permintaan info, pembaruan, statistik tersaring");

  const mine = (await ok(smp.rpc("my_reports"), "laporanku")).filter((r) => r.report_id === reportId);
  assert.equal(mine[0].status, "in_progress");
  const tl = await ok(smp.rpc("my_case_timeline", { p_report_id: reportId }), "linimasa");
  const text = JSON.stringify(tl);
  assert.ok(!text.includes("RAHASIA"), "tidak ada catatan internal di linimasa");
  assert.ok(tl.length >= 4, "linimasa lengkap");
  assert.deepEqual(Object.keys(tl[0]).sort(), ["message", "occurred_at", "status"]);
  await denied(sd.rpc("intake_queue"), "SD membuka penerimaan");
  step(`Pelajar melihat ${tl.length} pembaruan, status "${mine[0].status}", tanpa data internal`);
  }
}
console.log("selesai");
