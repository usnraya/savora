export type CaseLine = { reference: string; status: string; risk: string; urgent: boolean; date: string };

export type Summary = {
  total: number;
  active: number;
  urgent: number;
  highRisk: number;
  needsAction: number;
  referred: number;
  attention: CaseLine[];
};

const riskRank: Record<string, number> = { critical: 3, high: 2, medium: 1, low: 0, pending_assessment: 0 };

// Pure and display-only: it ranks what to look at first, it never assigns risk or changes a case.
export function summarize(lines: CaseLine[], limit = 5): Summary {
  const active = lines.filter((line) => line.status !== "closed");
  const attention = [...active]
    .sort((a, b) =>
      Number(b.urgent) - Number(a.urgent) ||
      (riskRank[b.risk] ?? 0) - (riskRank[a.risk] ?? 0) ||
      Date.parse(a.date) - Date.parse(b.date) ||
      a.reference.localeCompare(b.reference))
    .slice(0, limit);
  return {
    total: lines.length,
    active: active.length,
    urgent: active.filter((line) => line.urgent).length,
    highRisk: active.filter((line) => line.risk === "high" || line.risk === "critical").length,
    needsAction: active.filter((line) => line.status === "action_required").length,
    referred: lines.filter((line) => line.status === "referred").length,
    attention,
  };
}
