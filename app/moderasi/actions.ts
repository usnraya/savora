"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { act } from "@/lib/protection/rpc";

const id = z.string().uuid();
const field = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
};

const decision = z.enum(["approve", "publish", "request_revision", "reject", "archive"]);

export async function decideStory(formData: FormData) {
  const parsed = z.object({ id, decision, message: z.string().trim().max(1000) }).safeParse({
    id: field(formData, "id"), decision: field(formData, "decision"), message: field(formData, "message"),
  });
  if (!parsed.success) redirect("/moderasi?pesan=tidak-valid");
  await act("/moderasi", "moderate_story", {
    p_story_id: parsed.data.id, p_decision: parsed.data.decision, p_student_message: parsed.data.message || null,
  }, "tersimpan");
}

export async function decideResponse(formData: FormData) {
  const parsed = z.object({ id, decision: z.enum(["approve", "reject"]) }).safeParse({
    id: field(formData, "id"), decision: field(formData, "decision"),
  });
  if (!parsed.success) redirect("/moderasi?pesan=tidak-valid");
  await act("/moderasi", "moderate_response", { p_response_id: parsed.data.id, p_decision: parsed.data.decision }, "tersimpan");
}

export async function noteStory(formData: FormData) {
  const parsed = z.object({ id, note: z.string().trim().min(1).max(1000) }).safeParse({
    id: field(formData, "id"), note: field(formData, "note"),
  });
  if (!parsed.success) redirect("/moderasi?pesan=tidak-valid");
  await act("/moderasi", "add_story_internal_note", { p_story_id: parsed.data.id, p_note: parsed.data.note }, "tersimpan");
}
