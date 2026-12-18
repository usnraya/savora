import "server-only";

import { redirect } from "next/navigation";
import { after } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseClient } from "../supabase/server";
import { messageFor, reasonFrom, type Reason } from "./messages";

// Pages cannot write cookies (the proxy refreshes the session); actions can.
// Signed out: students go back to the App, staff pages pass "/portal".
export async function authedClient(writable: boolean, door: "/app" | "/portal" = "/app"): Promise<SupabaseClient> {
  const supabase = await createSupabaseClient(writable);
  if (!supabase) redirect("/akses-ditolak");
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect(door);
  return supabase;
}

export type Result<T> = { ok: true; data: T } | { ok: false; reason: Reason };

// Authorization is decided by the database function. Any failure is mapped to a safe reason.
export async function call<T>(supabase: SupabaseClient, fn: string, args?: Record<string, unknown>): Promise<Result<T>> {
  try {
    const { data, error } = await supabase.rpc(fn, args);
    if (error) return { ok: false, reason: reasonFrom(error.code, error.message) };
    return { ok: true, data: data as T };
  } catch {
    return { ok: false, reason: "gagal" };
  }
}

// Runs an action RPC and redirects with a flash key; redirect() must stay outside try/catch.
export async function act(path: string, fn: string, args: Record<string, unknown>, success: string,
  failures: Partial<Record<string, string>> = {}): Promise<never> {
  const supabase = await authedClient(true);
  const result = await call<unknown>(supabase, fn, args);
  // Database triggers queue push notifications for affected students; send them after the response.
  if (result.ok) after(async () => { await (await import("@/lib/push/send")).flushPush(); });
  redirect(`${path}?pesan=${result.ok ? success : failures[result.reason] ?? result.reason}`);
}

// Pages: no access redirects; any other failure is shown as a safe message by the caller.
export function guard<T>(result: Result<T>): T | null {
  if (result.ok) return result.data;
  if (result.reason === "tolak") redirect("/akses-ditolak");
  return null;
}

export function problem(reason: Reason): string {
  return messageFor(reason);
}
