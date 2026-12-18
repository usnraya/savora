"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { act } from "@/lib/protection/rpc";

// Fixed list of landing pages; a form field can never choose an arbitrary redirect.
const areas = { sekolah: "/sekolah/kasus", independen: "/independen", pemerintah: "/pemerintah/kasus", penerimaan: "/penerimaan" } as const;
type Area = keyof typeof areas;

const field = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
};
const area = z.enum(Object.keys(areas) as [Area]);
const id = z.string().uuid();
const reason = z.string().trim().max(1000);
const student = z.string().trim().max(500);

function read<T extends z.ZodType>(schema: T, formData: FormData, keys: string[]): { data: z.infer<T>; area: Area } {
  const parsed = schema.safeParse(Object.fromEntries(keys.map((key) => [key, field(formData, key)])));
  const where = area.safeParse(field(formData, "area"));
  const base = where.success ? areas[where.data] : "/akun";
  if (!parsed.success) redirect(`${base}?pesan=tidak-valid`);
  return { data: parsed.data, area: where.data as Area };
}

export async function updateCase(formData: FormData) {
  const { data, area: a } = read(z.object({ area, id, status: z.string().min(1).max(40), reason, student }), formData, ["area", "id", "status", "reason", "student"]);
  const args = { p_status: data.status, p_internal_reason: data.reason, p_student_update: data.student || null };
  if (a === "sekolah") await act(areas[a], "school_update_case", { p_case_id: data.id, ...args }, "tersimpan");
  if (a === "independen") await act(areas[a], "independent_update_case", { p_case_id: data.id, ...args }, "tersimpan");
  if (a === "pemerintah") await act(areas[a], "gov_update_case", { p_referral_id: data.id, ...args }, "tersimpan");
  redirect("/akun");
}

export async function referCase(formData: FormData) {
  const { data } = read(z.object({ area, id, reason }), formData, ["area", "id", "reason"]);
  // A case is referred once; say that plainly instead of the generic "already done".
  await act(areas.sekolah, "refer_case", { p_case_id: data.id, p_reason: data.reason }, "tersimpan", { "sudah-ada": "sudah-dirujuk" });
}

export async function setRisk(formData: FormData) {
  const { data, area: a } = read(z.object({ area, id, risk: z.enum(["low", "medium", "high", "critical"]), reason }), formData, ["area", "id", "risk", "reason"]);
  await act(areas[a], "set_case_risk", { p_case_id: data.id, p_risk: data.risk, p_reason: data.reason }, "tersimpan");
}

export async function addNote(formData: FormData) {
  const { data, area: a } = read(z.object({ area, id, note: z.string().trim().min(1).max(2000) }), formData, ["area", "id", "note"]);
  await act(areas[a], "add_case_internal_note", { p_case_id: data.id, p_note: data.note }, "tersimpan");
}

export async function requestInfo(formData: FormData) {
  const { data } = read(z.object({ area, id, message: z.string().trim().min(1).max(500) }), formData, ["area", "id", "message"]);
  await act(areas.pemerintah, "gov_request_info", { p_referral_id: data.id, p_message: data.message }, "tersimpan");
}

export async function assignOfficer(formData: FormData) {
  const { data } = read(z.object({ area, id, officer: id }), formData, ["area", "id", "officer"]);
  await act(areas.pemerintah, "government_assign_officer", { p_referral_id: data.id, p_officer: data.officer }, "tersimpan");
}

export async function assignCase(formData: FormData) {
  const { data } = read(z.object({ area, id, officer: id }), formData, ["area", "id", "officer"]);
  await act(areas.penerimaan, "intake_assign_case", { p_case_id: data.id, p_officer: data.officer }, "tersimpan");
}

export async function reviewIntake(formData: FormData) {
  const { data } = read(z.object({ area, id, route: z.enum(["school", "independent"]), reason }), formData, ["area", "id", "route", "reason"]);
  await act(areas.penerimaan, "intake_review", { p_case_id: data.id, p_route: data.route, p_internal_reason: data.reason }, "tersimpan");
}
