import { requireRole } from "@/lib/auth/authorize";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function Page() {
  try {
    await requireRole("student_sd");
  } catch {
    redirect("/akses-ditolak");
  }
  // The SD experience is the mobile app; the generic workspace page just hands over to it.
  redirect("/sd/app");
}
