import { describe, expect, it } from "vitest";
import { summarize, type CaseLine } from "../lib/protection/summary";

const line = (reference: string, patch: Partial<CaseLine> = {}): CaseLine => ({ reference, status: "under_assessment", risk: "pending_assessment", urgent: false, date: "2026-12-01T00:00:00Z", ...patch });

describe("summarize", () => {
  it("returns zeros for no cases", () => {
    expect(summarize([])).toEqual({ total: 0, active: 0, urgent: 0, highRisk: 0, needsAction: 0, referred: 0, attention: [] });
  });
  it("excludes closed cases from active counts and the attention list", () => {
    const s = summarize([line("A", { status: "closed", urgent: true, risk: "critical" }), line("B")]);
    expect(s).toMatchObject({ total: 2, active: 1, urgent: 0, highRisk: 0 });
    expect(s.attention.map((l) => l.reference)).toEqual(["B"]);
  });
  it("ranks urgent first, then risk, then the oldest", () => {
    const s = summarize([
      line("old-low", { risk: "low", date: "2026-01-01T00:00:00Z" }),
      line("new-high", { risk: "high", date: "2026-12-10T00:00:00Z" }),
      line("old-high", { risk: "high", date: "2026-12-01T00:00:00Z" }),
      line("urgent", { urgent: true, risk: "low" }),
    ]);
    expect(s.attention.map((l) => l.reference)).toEqual(["urgent", "old-high", "new-high", "old-low"]);
    expect(s.highRisk).toBe(2);
  });
  it("counts action-required and referred, and caps the list", () => {
    const many = Array.from({ length: 9 }, (_, i) => line(`C${i}`, { status: i < 2 ? "action_required" : i === 2 ? "referred" : "in_progress" }));
    const s = summarize(many);
    expect(s).toMatchObject({ needsAction: 2, referred: 1 });
    expect(s.attention).toHaveLength(5);
    expect(summarize(many, 2).attention).toHaveLength(2);
  });
  it("does not mutate its input", () => {
    const input = [line("B", { risk: "low" }), line("A", { risk: "high" })];
    summarize(input);
    expect(input.map((l) => l.reference)).toEqual(["B", "A"]);
  });
});
