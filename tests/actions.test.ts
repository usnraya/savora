import { beforeEach, describe, expect, it, vi } from "vitest";

const redirect = vi.fn((url: string) => { throw new Error(`redirect:${url}`); });
const act = vi.fn();
const call = vi.fn();
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@/lib/protection/rpc", () => ({ act, call, authedClient: async () => ({}) }));

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};
const uuid = "11111111-1111-4111-8111-111111111111";
const go = async (run: () => Promise<unknown>) => run().then(() => "no-redirect", (e: Error) => e.message);

beforeEach(() => { vi.clearAllMocks(); act.mockResolvedValue(undefined); });

describe("submitReport", () => {
  const base = { category: "intimidasi", description: "Laporan fiktif.", help: "tidak", contact: "aplikasi_saja" };
  it("rejects invalid input before any database call", async () => {
    const { submitReport } = await import("../app/lapor/actions");
    expect(await go(() => submitReport(form({ ...base, category: "lain" })))).toBe("redirect:/lapor?pesan=tidak-valid");
    expect(await go(() => submitReport(form({ ...base, description: "   " })))).toBe("redirect:/lapor?pesan=tidak-valid");
    expect(call).not.toHaveBeenCalled();
  });
  it("requires explicit confirmation to attach a story", async () => {
    const { submitReport } = await import("../app/lapor/actions");
    expect(await go(() => submitReport(form({ ...base, story: uuid })))).toBe("redirect:/lapor?pesan=konfirmasi");
    expect(call).not.toHaveBeenCalled();
  });
  it("sends the server-side route inputs only and redirects to the new report", async () => {
    call.mockResolvedValue({ ok: true, data: [{ report_id: uuid, case_reference: "ASG-DEMO-000001" }] });
    const { submitReport } = await import("../app/lapor/actions");
    expect(await go(() => submitReport(form({ ...base, help: "ya", staff: "on" })))).toBe(`redirect:/lapor/${uuid}?pesan=terkirim`);
    expect(call).toHaveBeenCalledWith(expect.anything(), "submit_report", {
      p_category: "intimidasi", p_description: "Laporan fiktif.", p_needs_immediate_help: true,
      p_contact_preference: "aplikasi_saja", p_involves_school_staff: true, p_story_id: null, p_confirm_story_transfer: false,
    });
  });
  it("shows a safe reason when the database refuses", async () => {
    call.mockResolvedValue({ ok: false, reason: "tolak" });
    const { submitReport } = await import("../app/lapor/actions");
    expect(await go(() => submitReport(form(base)))).toBe("redirect:/lapor?pesan=tolak");
  });
});

describe("case actions", () => {
  it("never take a redirect target or role from the form", async () => {
    const { updateCase } = await import("../app/kasus-actions");
    expect(await go(() => updateCase(form({ area: "https://evil.example", id: uuid, status: "closed" })))).toBe("redirect:/akun?pesan=tidak-valid");
    expect(act).not.toHaveBeenCalled();
  });
  it("route each area to its own database function", async () => {
    const { updateCase } = await import("../app/kasus-actions");
    await go(() => updateCase(form({ area: "sekolah", id: uuid, status: "in_progress", reason: "", student: "" })));
    await go(() => updateCase(form({ area: "pemerintah", id: uuid, status: "in_progress", reason: "", student: "" })));
    await go(() => updateCase(form({ area: "independen", id: uuid, status: "in_progress", reason: "", student: "" })));
    expect(act.mock.calls.map((c) => c[1])).toEqual(["school_update_case", "gov_update_case", "independent_update_case"]);
    expect(act.mock.calls[1][2]).toHaveProperty("p_referral_id", uuid);
  });
  it("reject non-UUID ids and unknown risk values", async () => {
    const { setRisk } = await import("../app/kasus-actions");
    expect(await go(() => setRisk(form({ area: "sekolah", id: "1; drop", risk: "low", reason: "alasan cukup" })))).toBe("redirect:/sekolah/kasus?pesan=tidak-valid");
    expect(await go(() => setRisk(form({ area: "sekolah", id: uuid, risk: "pending_assessment", reason: "alasan cukup" })))).toBe("redirect:/sekolah/kasus?pesan=tidak-valid");
    expect(act).not.toHaveBeenCalled();
  });
});

describe("government actions", () => {
  const kasus = "22222222-2222-4222-8222-222222222222";
  it("reject bad input and never redirect outside the referral page", async () => {
    const g = await import("../components/government/protect-actions");
    expect(await go(() => g.assignProtectOfficer(form({ id: uuid, officer: "bukan-uuid" })))).toBe("redirect:/pemerintah/triase?pesan=tidak-valid");
    expect(await go(() => g.setProtectRisk(form({ id: uuid, kasus, risk: "pending_assessment", reason: "alasan cukup" })))).toBe(`redirect:/pemerintah/kasus/${uuid}?pesan=tidak-valid`);
    expect(await go(() => g.addProtectNote(form({ id: "https://evil.example", kasus, note: "x" })))).toBe("redirect:/pemerintah/kasus?pesan=tidak-valid");
    expect(await go(() => g.requestProtectInfo(form({ id: uuid, message: "   " })))).toBe(`redirect:/pemerintah/kasus/${uuid}?pesan=tidak-valid`);
    expect(act).not.toHaveBeenCalled();
  });
  it("call the right database function and land on the referral page", async () => {
    const g = await import("../components/government/protect-actions");
    await g.updateProtectCase(form({ id: uuid, status: "in_progress", reason: "", student: "" }));
    await g.setProtectRisk(form({ id: uuid, kasus, risk: "high", reason: "Dasar penilaian fiktif" }));
    await g.addProtectNote(form({ id: uuid, kasus, note: "Catatan fiktif" }));
    await g.requestProtectInfo(form({ id: uuid, message: "Mohon informasi tambahan." }));
    await g.assignProtectOfficer(form({ id: uuid, officer: kasus }));
    expect(act.mock.calls.map((c) => [c[0], c[1]])).toEqual([
      [`/pemerintah/kasus/${uuid}`, "gov_update_case"], [`/pemerintah/kasus/${uuid}`, "set_case_risk"],
      [`/pemerintah/kasus/${uuid}`, "add_case_internal_note"], [`/pemerintah/kasus/${uuid}`, "gov_request_info"],
      ["/pemerintah/triase", "government_assign_officer"],
    ]);
    expect(act.mock.calls[1][2]).toEqual({ p_case_id: kasus, p_risk: "high", p_reason: "Dasar penilaian fiktif" });
  });
});
