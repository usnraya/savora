import { permanentRedirect } from "next/navigation";

// The landing page moved to "/" (SAVORA Website). Old links keep working.
export default function TentangPage() {
  permanentRedirect("/");
}
