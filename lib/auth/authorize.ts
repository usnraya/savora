import "server-only";

import { createSupabaseClient } from "../supabase/server";

export const roles = ["student_sd", "student_smp", "student_sma", "school", "government"] as const;
export type Role = (typeof roles)[number];

// Role membership is not authorization for individual cases or institutions.
export async function requireRole(role: Role): Promise<{ userId: string }> {
  if (!(roles as readonly string[]).includes(role)) throw new Error("Forbidden");
  try {
    const client = await createSupabaseClient(false);
    if (!client) throw new Error("Unavailable");
    const { data, error } = await client.auth.getUser();
    if (error || !data.user?.id) throw new Error("Unauthenticated");
    const result = await client.rpc("my_experience_roles");
    if (result.error || !Array.isArray(result.data) ||
        !result.data.every((value: unknown) => typeof value === "string" && (roles as readonly string[]).includes(value)) ||
        !result.data.includes(role)) throw new Error("Forbidden");
    return { userId: data.user.id };
  } catch {
    throw new Error("Forbidden");
  }
}
