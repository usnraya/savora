import { permanentRedirect } from "next/navigation";

// The landing page lives at /beranda (SAVORA Website). Old links keep working.
export default function TentangPage() {
  permanentRedirect("/beranda");
}
