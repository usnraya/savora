import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const mocks = vi.hoisted(() => ({ createClient: vi.fn() }));
vi.mock("../lib/supabase/server", () => ({ createSupabaseClient: mocks.createClient }));
import { requireRole, roles } from "../lib/auth/authorize";

const client = (user: unknown, data: unknown, error: unknown = null) => ({
  auth: { getUser: vi.fn().mockResolvedValue({ data: { user }, error: null }) },
  rpc: vi.fn().mockResolvedValue({ data, error }),
});

describe("trusted role authorization", () => {
  beforeEach(() => vi.resetAllMocks());

  it.each(roles)("accepts verified %s membership", async (role) => {
    const c = client({ id: "verified", user_metadata: { role: "government" } }, [role]);
    mocks.createClient.mockResolvedValue(c);
    await expect(requireRole(role)).resolves.toEqual({ userId: "verified" });
    expect(c.rpc).toHaveBeenCalledWith("my_experience_roles");
    expect(mocks.createClient).toHaveBeenCalledWith(false);
  });

  it("ignores client metadata and rejects missing roles", async () => {
    mocks.createClient.mockResolvedValue(client({ id: "verified", user_metadata: { role: "government" } }, []));
    await expect(requireRole("government")).rejects.toThrow("Forbidden");
  });

  it.each([null, {}, ["government", "unknown"], "government"])("rejects malformed role response %s", async (data) => {
    mocks.createClient.mockResolvedValue(client({ id: "verified" }, data));
    await expect(requireRole("government")).rejects.toThrow("Forbidden");
  });

  it("rejects authentication errors before querying roles", async () => {
    const c = client({ id: "verified" }, ["school"]);
    c.auth.getUser.mockResolvedValue({ data: { user: { id: "verified" } }, error: new Error("invalid") });
    mocks.createClient.mockResolvedValue(c);
    await expect(requireRole("school")).rejects.toThrow("Forbidden");
    expect(c.rpc).not.toHaveBeenCalled();
  });

  it("rejects unavailable configuration, invalid sessions, and RPC errors", async () => {
    mocks.createClient.mockResolvedValueOnce(null)
      .mockResolvedValueOnce(client(null, ["school"]))
      .mockResolvedValueOnce(client({ id: "verified" }, ["school"], new Error("database")))
      .mockRejectedValueOnce(new Error("network"));
    for (let i = 0; i < 4; i++) await expect(requireRole("school")).rejects.toThrow("Forbidden");
  });
});
