import { beforeEach, describe, expect, it, vi } from "vitest";

const { createClient, signIn, signOut, redirect } = vi.hoisted(() => ({
  createClient: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
  redirect: vi.fn((path: string) => { throw new Error(`redirect:${path}`); }),
}));
vi.mock("../lib/supabase/server", () => ({ createSupabaseClient: createClient }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined, set: () => undefined }), headers: async () => new Headers() }));
import { login, logout } from "../app/login/actions";

function form(email: string, password: string) {
  const data = new FormData();
  data.set("email", email);
  data.set("password", password);
  return data;
}

describe("auth actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createClient.mockResolvedValue({ auth: { signInWithPassword: signIn, signOut } });
  });

  it("rejects invalid inputs before contacting Supabase", async () => {
    await expect(login(form("bad", "password"))).rejects.toThrow("redirect:/masuk?galat=masuk");
    expect(createClient).not.toHaveBeenCalled();
  });

  it("signs in with validated credentials", async () => {
    signIn.mockResolvedValue({ error: null });
    await expect(login(form(" user@example.com ", " secret "))).rejects.toThrow("redirect:/");
    expect(redirect).toHaveBeenCalledWith("/app");
    expect(signIn).toHaveBeenCalledWith({ email: "user@example.com", password: " secret " });
  });

  it("returns to an installed app launcher only from a fixed allowlist", async () => {
    signIn.mockResolvedValue({ error: null });
    const withNext = (next: string) => { const f = form("user@example.com", "secret"); f.set("next", next); return f; };
    await expect(login(withNext("/buka/smp"))).rejects.toThrow("redirect:/smp/app");
    for (const bad of ["https://evil.example", "//evil.example", "/akun", "/buka/admin", "/buka/sd/../x"]) {
      await expect(login(withNext(bad))).rejects.toThrow("redirect:/");
    }
    signIn.mockResolvedValueOnce({ error: new Error("private") });
    await expect(login(withNext("/buka/sd"))).rejects.toThrow("redirect:/masuk?galat=masuk&next=%2Fbuka%2Fsd");
  });

  it("uses the same generic failure for missing configuration and provider errors", async () => {
    createClient.mockResolvedValueOnce(null);
    await expect(login(form("user@example.com", "secret"))).rejects.toThrow("redirect:/masuk?galat=masuk");
    signIn.mockResolvedValueOnce({ error: new Error("private") });
    await expect(login(form("user@example.com", "secret"))).rejects.toThrow("redirect:/masuk?galat=masuk");
  });

  it("signs out locally and reports failures", async () => {
    signOut.mockResolvedValueOnce({ error: null }).mockRejectedValueOnce(new Error("private"));
    await expect(logout()).rejects.toThrow("redirect:/app?keluar=1");
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    await expect(logout()).rejects.toThrow("redirect:/app?galat=keluar");
  });

  it("continues a Portal sign-in to an allowed page only", async () => {
    const staff = (lanjut: string) => { const f = form("guru@example.com", "secret"); f.set("untuk", "staf"); f.set("lanjut", lanjut); return f; };
    signIn.mockResolvedValue({ error: null });
    await expect(login(staff("gabung-staf"))).rejects.toThrow("redirect:/portal?lanjut=gabung-staf");
    await expect(login(staff("https://evil.example"))).rejects.toThrow(/redirect:\/portal$/);
  });

  it("returns a student who signs out from the Portal page to the Portal", async () => {
    signOut.mockResolvedValueOnce({ error: null });
    const leave = new FormData();
    leave.set("ke", "portal");
    await expect(logout(leave)).rejects.toThrow("redirect:/portal?keluar=1");
  });
});

describe("username login", () => {
  it("does not send malformed usernames to the provider", async () => {
    vi.clearAllMocks();
    const data = new FormData();
    data.set("identifier", "a b");
    data.set("secret", "123456");
    await expect(login(data)).rejects.toThrow("redirect:/masuk?galat=masuk");
    expect(createClient).not.toHaveBeenCalled();
  });

  it("fails closed for usernames when the server key is missing", async () => {
    vi.clearAllMocks();
    const data = new FormData();
    data.set("identifier", "awan274");
    data.set("secret", "123456");
    await expect(login(data)).rejects.toThrow("redirect:/masuk?galat=masuk");
    expect(signIn).not.toHaveBeenCalled();
  });
});
