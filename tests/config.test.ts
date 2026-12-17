import { afterEach, describe, expect, it, vi } from "vitest";
import { supabaseConfig, validateSupabaseConfig } from "../lib/supabase/config";
import { NextRequest } from "next/server";
import { proxy } from "../proxy";

const createServerClient = vi.hoisted(() => vi.fn());
vi.mock("@supabase/ssr", () => ({ createServerClient }));

const jwt = (role: string) => `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify({ role })).replace(/=/g, "")}.signature`;
const setConfig = (url: string, key: string) => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", key);
};

afterEach(() => vi.unstubAllEnvs());

describe("Supabase configuration", () => {
  it("accepts trimmed public keys and local development URLs", () => {
    setConfig(" https://example.supabase.co ", ` ${jwt("anon")} `);
    expect(supabaseConfig()).toEqual({ url: "https://example.supabase.co", key: jwt("anon") });
    setConfig("http://127.0.0.1:54321", jwt("anon"));
    expect(supabaseConfig()).not.toBeNull();
    setConfig("https://example.com/supabase", "sb_publishable_abc-123");
    expect(supabaseConfig()).not.toBeNull();
  });

  it("does not initialize auth in the proxy for invalid configuration", async () => {
    setConfig("https://example.com", "sb_secret_private");
    await proxy(new NextRequest("https://example.com/akun"));
    expect(createServerClient).not.toHaveBeenCalled();
  });

  it.each([
    ["", "sb_publishable_ok"],
    ["not a url", "sb_publishable_ok"],
    ["http://example.com", "sb_publishable_ok"],
    ["https://user:password@example.com", "sb_publishable_ok"],
    ["https://example.com?secret=private", "sb_publishable_ok"],
    ["https://example.com", ""],
    ["https://example.com", "sb_secret_private"],
    ["https://example.com", jwt("service_role")],
    ["https://example.com", "not-a-key"],
  ])("rejects missing or invalid configuration without exposing values", (url, key) => {
    setConfig(url, key);
    const result = validateSupabaseConfig();
    expect(result.config).toBeNull();
    expect(result.error).toBeTruthy();
    if (key && key.length > 15) expect(result.error).not.toContain(key);
    if (url && url.length > 15) expect(result.error).not.toContain(url);
    expect(supabaseConfig()).toBeNull();
  });
});
