'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { authedClient, call } from '@/lib/protection/rpc';
import { contactPreferences, reportCategories } from '@/lib/protection/labels';

const schema = z.object({
  category: z.enum(Object.keys(reportCategories) as [keyof typeof reportCategories]),
  description: z.string().trim().min(1).max(3000),
  help: z.enum(['ya', 'tidak']),
  contact: z.enum(Object.keys(contactPreferences) as [keyof typeof contactPreferences]),
  staff: z.boolean(),
});

const text = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === 'string' ? value : '';
};

// Same database function as the general report form. Routing, reference and permissions are server-side;
// SD reports never carry a Safe Space story (Safe Space is for grade 7+).
export async function submitChildReport(formData: FormData) {
  const parsed = schema.safeParse({
    category: text(formData, 'category'),
    description: text(formData, 'description'),
    help: text(formData, 'help'),
    contact: text(formData, 'contact'),
    staff: formData.get('staff') === 'on',
  });
  if (!parsed.success) redirect('/sd/app/lapor?pesan=tidak-valid');
  const v = parsed.data;
  const supabase = await authedClient(true);
  const result = await call<{ report_id: string }[]>(supabase, 'submit_report', {
    p_category: v.category,
    p_description: v.description,
    p_needs_immediate_help: v.help === 'ya',
    p_contact_preference: v.contact,
    p_involves_school_staff: v.staff,
    p_story_id: null,
    p_confirm_story_transfer: false,
  });
  if (!result.ok) redirect(`/sd/app/lapor?pesan=${result.reason}`);
  const id = result.data?.[0]?.report_id;
  redirect(id && z.string().uuid().safeParse(id).success ? `/sd/app/lapor/${id}?pesan=terkirim` : '/sd/app/lapor?pesan=terkirim');
}
