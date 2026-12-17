import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({ createServerClient: vi.fn(), createClient: vi.fn(), redirect: vi.fn((url: string) => { throw new Error(`redirect:${url}`); }) }));
vi.mock("@supabase/ssr", () => ({ createServerClient: mocks.createServerClient }));
vi.mock("../lib/supabase/server", () => ({ createSupabaseClient: mocks.createClient }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined, set: () => undefined }), headers: async () => new Headers() }));

import { proxy } from "../proxy";
import AccountPage from "../app/akun/page";
import { login, logout } from "../app/login/actions";

describe("session management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test_fixture");
  });

  it("refreshes request and response cookies through verified getUser", async () => {
    mocks.createServerClient.mockImplementation((_url, _key, options) => ({
      auth: { getUser: async () => {
        options.cookies.setAll([{ name: "session", value: "fresh", options: { httpOnly: true, path: "/" } }], { "Cache-Control": "private, no-cache, no-store, must-revalidate, max-age=0", "Expires": "0", "Pragma": "no-cache" });
        options.cookies.setAll([{ name: "extra", value: "value", options: { path: "/" } }], {});
        return { data: { user: null }, error: null };
      } },
    }));
    const request = new NextRequest("https://example.com/akun");
    const response = await proxy(request);
    expect(request.cookies.get("session")?.value).toBe("fresh");
    expect(response.cookies.get("session")).toMatchObject({ value: "fresh", httpOnly: true, path: "/" });
    expect(response.headers.get("x-middleware-request-cookie")).toContain("session=fresh");
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("expires")).toBe("0");
    expect(response.headers.get("pragma")).toBe("no-cache");
  });

  it("passes through when configuration is missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", " ");
    const response = await proxy(new NextRequest("https://example.com/akun"));
    expect(response.status).toBe(200);
    expect(mocks.createServerClient).not.toHaveBeenCalled();
    mocks.createClient.mockResolvedValue(null);
    expect(await AccountPage()).toBeTruthy();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("rejects missing or unverified users", async () => {
    mocks.createClient.mockResolvedValue({ auth: { getUser: async () => ({ data: { user: null }, error: new Error("invalid") }) } });
    await expect(AccountPage()).rejects.toThrow("redirect:/app");
    expect(mocks.createClient).toHaveBeenCalledWith(false);
  });

  it("redirects successful login to the account and handles logout failure", async () => {
    const signInWithPassword = vi.fn().mockResolvedValue({ error: null });
    const signOut = vi.fn().mockResolvedValue({ error: new Error("unavailable") });
    mocks.createClient.mockResolvedValue({ auth: { signInWithPassword, signOut } });
    const form = new FormData();
    form.set("email", "demo@example.com");
    form.set("password", "password");
    await expect(login(form)).rejects.toThrow("redirect:/");
    await expect(logout()).rejects.toThrow("redirect:/app?galat=keluar");
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("sends a user with exactly one space straight to it", async () => {
    const getUser = vi.fn().mockResolvedValue({ data: { user: { id: "verified" } }, error: null });
    const rpc = vi.fn().mockResolvedValue({ data: ["student_sd"], error: null });
    mocks.createClient.mockResolvedValue({ auth: { getUser }, rpc });
    await expect(AccountPage()).rejects.toThrow("redirect:/play");
    expect(getUser).toHaveBeenCalledOnce();
    expect(rpc).toHaveBeenCalledWith("my_experience_roles");
  });

  it("lists spaces when a user has several", async () => {
    const getUser = vi.fn().mockResolvedValue({ data: { user: { id: "verified" } }, error: null });
    const rpc = vi.fn().mockResolvedValue({ data: ["school", "government"], error: null });
    mocks.createClient.mockResolvedValue({ auth: { getUser }, rpc });
    expect(await AccountPage()).toBeTruthy();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("shows the empty state when a role query fails", async () => {
    const getUser = vi.fn().mockResolvedValue({ data: { user: { id: "verified" } }, error: null });
    const rpc = vi.fn().mockResolvedValue({ data: null, error: { message: "x" } });
    mocks.createClient.mockResolvedValue({ auth: { getUser }, rpc });
    expect(await AccountPage()).toBeTruthy();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});
