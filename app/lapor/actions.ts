"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { authedClient, call } from "@/lib/protection/rpc";
import { contactPreferences, reportCategories } from "@/lib/protection/labels";

const report = z.object({
  category: z.enum(Object.keys(reportCategories) as [keyof typeof reportCategories]),
  description: z.string().trim().min(1).max(3000),
  help: z.enum(["ya", "tidak"]),
  contact: z.enum(Object.keys(contactPreferences) as [keyof typeof contactPreferences]),
  staff: z.boolean(),
  story: z.string().uuid().nullable(),
  confirm: z.boolean(),
});

const text = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
};

export async function submitReport(formData: FormData) {
  const parsed = report.safeParse({
    category: text(formData, "category"),
    description: text(formData, "description"),
    help: text(formData, "help"),
    contact: text(formData, "contact"),
    staff: formData.get("staff") === "on",
    story: text(formData, "story") || null,
    confirm: formData.get("confirm") === "on",
  });
  if (!parsed.success) redirect("/lapor?pesan=tidak-valid");
  const v = parsed.data;
  if (v.story && !v.confirm) redirect("/lapor?pesan=konfirmasi");

  const supabase = await authedClient(true);
  const result = await call<{ report_id: string }[]>(supabase, "submit_report", {
    p_category: v.category,
    p_description: v.description,
    p_needs_immediate_help: v.help === "ya",
    p_contact_preference: v.contact,
    p_involves_school_staff: v.staff,
    p_story_id: v.story,
    p_confirm_story_transfer: v.confirm,
  });
  const id = result.ok ? result.data?.[0]?.report_id : undefined;
  if (!result.ok) redirect(`/lapor?pesan=${result.reason}`);
  redirect(id && z.string().uuid().safeParse(id).success ? `/lapor/${id}?pesan=terkirim` : "/lapor?pesan=terkirim");
}
