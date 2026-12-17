"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { act } from "@/lib/protection/rpc";
import { storyCategories, supports } from "@/lib/protection/labels";

const id = z.string().uuid();
const category = z.enum(Object.keys(storyCategories) as [keyof typeof storyCategories]);
const support = z.enum(Object.keys(supports) as [keyof typeof supports]);
const body = (max: number) => z.string().trim().min(1).max(max);

const field = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
};

export async function submitStory(formData: FormData) {
  const parsed = z.object({ category, body: body(3000) }).safeParse({ category: field(formData, "category"), body: field(formData, "body") });
  if (!parsed.success) redirect("/ruang-aman?pesan=tidak-valid");
  await act("/ruang-aman", "submit_story", { p_category: parsed.data.category, p_body: parsed.data.body }, "terkirim");
}

export async function resubmitStory(formData: FormData) {
  const parsed = z.object({ id, body: body(3000) }).safeParse({ id: field(formData, "id"), body: field(formData, "body") });
  if (!parsed.success) redirect("/ruang-aman?pesan=tidak-valid");
  await act("/ruang-aman", "resubmit_story", { p_story_id: parsed.data.id, p_body: parsed.data.body }, "terkirim");
}

export async function sendSupport(formData: FormData) {
  const parsed = z.object({ id, support }).safeParse({ id: field(formData, "id"), support: field(formData, "support") });
  if (!parsed.success) redirect("/ruang-aman?pesan=tidak-valid");
  await act(`/ruang-aman/${parsed.data.id}`, "add_story_support", { p_story_id: parsed.data.id, p_support: parsed.data.support }, "tersimpan");
}

export async function sendResponse(formData: FormData) {
  const parsed = z.object({ id, body: body(1000) }).safeParse({ id: field(formData, "id"), body: field(formData, "body") });
  if (!parsed.success) redirect("/ruang-aman?pesan=tidak-valid");
  await act(`/ruang-aman/${parsed.data.id}`, "submit_response", { p_story_id: parsed.data.id, p_body: parsed.data.body }, "terkirim");
}
