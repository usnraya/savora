"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { classroomExpiryCookie, requestClassroomSession } from "../../lib/auth/classroom";
import { currentDeviceHash } from "../../lib/auth/device";
import { verifyPin } from "../../lib/auth/pin";
import { attemptKey, sha256Hex } from "../../lib/auth/secrets";
import { startStudentSession } from "../../lib/auth/student-session";
import { createAdminClient, internalEmail } from "../../lib/supabase/admin";
import { createSupabaseClient } from "../../lib/supabase/server";
import { pushCookie } from "../../lib/push/subscription";

const usernamePattern = /^[a-z][a-z0-9]{3,19}$/;
const credentials = z.object({
  identifier: z.string().trim().min(1).max(254),
  secret: z.string().min(1).max(1024),
});

// Fixed allowlist only: installed app launchers can return to their own page after login.
const destinations: Record<string, string> = { "/buka/sd": "/sd/app", "/buka/smp": "/smp/app", "/buka/sma": "/sma/app" };

async function underLimit(identifier: string) {
  const admin = createAdminClient();
  // Without the service key only demo email login works; Supabase Auth applies its own limits.
  if (!admin) return true;
  const source = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const checks = await Promise.all([
    admin.rpc("svc_note_attempt", { p_key_hash: attemptKey("login-id", identifier), p_kind: "login", p_window_seconds: 900, p_max: 10 }),
    admin.rpc("svc_note_attempt", { p_key_hash: attemptKey("login-ip", source), p_kind: "login", p_window_seconds: 900, p_max: 40 }),
  ]);
  // Before migration 11 exists the RPC errors; do not lock everyone out of the demo.
  return checks.every((check) => check.error || check.data === true);
}

type Target = { kind: "password"; email: string } | { kind: "pin"; username: string | null; cardHash: string | null } | null;

// Username accounts: SMP/SMA sign in with an internal address and password; SD accounts use a PIN
// that is checked on this server together with proof that this device is registered to them.
async function resolveTarget(identifier: string, card: string | null): Promise<Target> {
  if (card) return /^[A-Za-z0-9_-]{20,64}$/.test(card) ? { kind: "pin", username: null, cardHash: sha256Hex(card) } : null;
  if (identifier.includes("@")) return z.string().email().safeParse(identifier).success ? { kind: "password", email: identifier } : null;
  if (!usernamePattern.test(identifier)) return null;
  const admin = createAdminClient();
  if (!admin) return null;
  const { data, error } = await admin.rpc("svc_username_login_target", { p_username: identifier });
  if (error || !data || typeof data !== "object") return null;
  const target = data as { account_id?: unknown; method?: unknown };
  if (typeof target.account_id !== "string") return null;
  if (target.method === "username_password") return { kind: "password", email: internalEmail(target.account_id) };
  if (target.method === "sd_pin") return { kind: "pin", username: identifier, cardHash: null };
  return null;
}

// Returns a redirect target. A right PIN on an unregistered device never opens a session.
async function pinLogin(target: { username: string | null; cardHash: string | null }, pin: string): Promise<string> {
  const admin = createAdminClient();
  if (!admin || !/^[0-9]{6}$/.test(pin)) return "/masuk?jenjang=sd&galat=masuk";
  const deviceHash = await currentDeviceHash();
  const { data, error } = await admin.rpc("svc_pin_login_target", { p_username: target.username, p_card_hash: target.cardHash, p_device_hash: deviceHash });
  const found = (data ?? {}) as { ok?: boolean; reason?: string; account_id?: string; pin_hash?: string; device_ok?: boolean };
  if (error || !found.ok || !found.account_id || !found.pin_hash) return found.reason === "locked" ? "/masuk?jenjang=sd&galat=terkunci" : "/masuk?jenjang=sd&galat=masuk";
  const right = await verifyPin(pin, found.pin_hash);
  // Lock-out counts wrong PINs only; a right PIN on an unknown device is not a guess.
  await admin.rpc("svc_record_pin_result", { p_account: found.account_id, p_success: right, p_device_hash: deviceHash });
  if (!right) return "/masuk?jenjang=sd&galat=masuk";
  // Unknown device: no session. A shared classroom computer can ask the teacher for a short session.
  if (!found.device_ok) return (await requestClassroomSession(found.account_id)) ? "/masuk/kelas" : "/masuk?jenjang=sd&galat=perangkat";
  return (await startStudentSession(found.account_id)) ? "/app" : "/masuk?jenjang=sd&galat=masuk";
}

export async function login(formData: FormData) {
  // A new sign-in is never a classroom session; drop any leftover expiry from an earlier one.
  (await cookies()).set(classroomExpiryCookie, "", { path: "/", maxAge: 0 });
  const rawCard = formData.get("kartu");
  const card = typeof rawCard === "string" && rawCard ? rawCard : null;
  const parsed = credentials.safeParse({
    identifier: card ? "kartu" : formData.get("identifier") ?? formData.get("email"),
    secret: formData.get("secret") ?? formData.get("password"),
  });
  const next = formData.get("next");
  const allowed = typeof next === "string" && Object.hasOwn(destinations, next) ? next : null;
  const staff = formData.get("untuk") === "staf";
  // Portal sign-in started from "Punya kode staf?" or "Daftarkan sekolah" continues there (fixed list).
  const rawNext = formData.get("lanjut");
  const portalNext = staff && (rawNext === "gabung-staf" || rawNext === "daftar-sekolah") ? `lanjut=${rawNext}` : null;
  // Stay on the chosen level's sign-in after a mistake (fixed list, never a free redirect).
  const rawLevel = formData.get("jenjang");
  const level = rawLevel === "sd" || rawLevel === "smp" || rawLevel === "sma" ? rawLevel : null;
  const failWith = (code: "masuk" | "coba-nanti") => allowed ? `/masuk?galat=${code}&next=${encodeURIComponent(allowed)}`
    : staff ? `/portal?galat=${code}${portalNext ? `&${portalNext}` : ""}` : level ? `/masuk?jenjang=${level}&galat=${code}` : `/masuk?galat=${code}`;
  let destination = failWith("masuk");
  if (parsed.success) {
    try {
      const identifier = parsed.data.identifier.toLowerCase();
      // Count the attempt before looking the account up, so the answer is the same whether or not it exists.
      const limited = !(await underLimit(card ? `kartu:${sha256Hex(card)}` : identifier));
      if (limited) destination = failWith("coba-nanti");
      const target = limited ? null : await resolveTarget(identifier, card);
      if (target) {
        if (target.kind === "pin") {
          destination = await pinLogin(target, parsed.data.secret);
        } else {
          const supabase = await createSupabaseClient();
          if (supabase) {
            const { error } = await supabase.auth.signInWithPassword({ email: target.email, password: parsed.data.secret });
            if (!error) destination = allowed ? destinations[allowed] : staff ? (portalNext ? `/portal?${portalNext}` : "/portal") : "/app";
          }
        }
      }
    } catch {
      // Authentication failures must not expose provider or configuration details.
    }
  }
  redirect(destination);
}

export async function logout(form?: FormData) {
  let success = false;
  // Leave through the same door: staff back to the Portal, students back to the App
  // (or to the Portal when they signed out from the Portal page).
  let door = form instanceof FormData && form.get("ke") === "portal" ? "/portal" : "/app";
  (await cookies()).set(classroomExpiryCookie, "", { path: "/", maxAge: 0 });
  try {
    const supabase = await createSupabaseClient();
    if (supabase) {
      const roles = typeof supabase.rpc === "function" ? await supabase.rpc("my_experience_roles").then((r) => r.data, () => null) : null;
      if (Array.isArray(roles) && roles.some((role) => role === "school" || role === "government")) door = "/portal";
      // This device stops receiving notifications for the account that is leaving.
      const pushId = (await cookies()).get(pushCookie)?.value;
      if (pushId && /^[0-9a-f-]{36}$/.test(pushId) && typeof supabase.rpc === "function") {
        await supabase.rpc("delete_push_subscription", { p_id: pushId }).then(() => undefined, () => undefined);
      }
      (await cookies()).set(pushCookie, "", { path: "/", maxAge: 0 });
      const { error } = await supabase.auth.signOut({ scope: "local" });
      success = !error;
    }
  } catch {
    // Do not claim success when the provider or cookie update fails.
  }
  redirect(success ? `${door}?keluar=1` : `${door}?galat=keluar`);
}
