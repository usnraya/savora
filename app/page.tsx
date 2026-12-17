import { redirect } from "next/navigation";

// The site address opens the student App straight away. The public website lives at /beranda.
// Temporary (307) so the choice can change later without browsers caching it.
export default function Root() {
  redirect("/app");
}
