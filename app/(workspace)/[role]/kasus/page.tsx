import { notFound } from "next/navigation";
import { SchoolCases } from "@/components/school/school-cases";
import styles from "@/components/protection/protection.module.css";
import { flashFor } from "@/lib/protection/messages";

export const dynamic = "force-dynamic";

// School case list. The government portal has its own pages under app/pemerintah.
export default async function Cases({ params, searchParams }: {
  params: Promise<{ role: string }>; searchParams: Promise<{ pesan?: string; tab?: string }>;
}) {
  const { role } = await params;
  if (role !== "sekolah") notFound();
  const flash = flashFor((await searchParams).pesan);
  // School staff land here after every case action; the result message must be shown to them too.
  const flashEl = flash && <p role={flash.tone === "error" ? "alert" : "status"} className={`${styles.flash} ${flash.tone === "ok" ? styles.flashOk : styles.flashError}`}>{flash.text}</p>;
  return <SchoolCases searchParams={searchParams} flash={flashEl} />;
}
