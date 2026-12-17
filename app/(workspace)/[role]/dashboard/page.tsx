import { notFound, redirect } from "next/navigation";
import { Dashboard } from "@/components/workspace/dashboard";
import { SchoolDashboard } from "@/components/school/school-dashboard";
import { InstitutionSummary } from "@/components/workspace/institution-summary";
import { isWorkspaceRole, roles } from "@/components/workspace/roles";
import { requireRole } from "@/lib/auth/authorize";

export default async function Page({ params }: { params: Promise<{ role: string }> }) {
  const { role } = await params;
  if (!isWorkspaceRole(role)) notFound();
  try {
    await requireRole(roles[role].authRole);
  } catch {
    redirect("/akses-ditolak");
  }
  // SMP students use the mobile app; this generic page stays reachable for the other roles.
  if (role === "smp") redirect("/smp/app");
  if (role === "sma") redirect("/sma/app");
  if (role === "sekolah") return <SchoolDashboard />;
  return <Dashboard role={role} summary={role === "pemerintah" ? <InstitutionSummary role={role} /> : undefined} />;
}
