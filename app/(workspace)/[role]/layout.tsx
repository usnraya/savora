import { notFound, redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/authorize";
import { readSession } from "@/lib/auth/session";
import { isWorkspaceRole, roles } from "@/components/workspace/roles";
import { WorkspaceShell } from "@/components/workspace/shell";
import { SchoolShell } from "@/components/school/school-shell";

export const dynamic = "force-dynamic";

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ role: string }> }) {
  const { role } = await params;
  if (!isWorkspaceRole(role)) notFound();
  // Signed out on a staff space: send them to the staff sign-in. Student spaces and wrong roles get
  // the access-denied page, which offers the normal sign-in when no one is signed in.
  const staffSpace = role === "sekolah" || role === "pemerintah";
  if (staffSpace && !(await readSession()).signedIn) redirect("/portal");
  try {
    await requireRole(roles[role].authRole);
  } catch {
    redirect("/akses-ditolak");
  }
  return role === "sekolah" ? <SchoolShell>{children}</SchoolShell> : <WorkspaceShell role={role}>{children}</WorkspaceShell>;
}
