import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseConfig } from "./lib/supabase/config";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const config = supabaseConfig();
  if (!config) return response;

  const supabase = createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (items, headers) => {
        items.forEach(({ name, value }) => request.cookies.set(name, value));
        const previous = response;
        response = NextResponse.next({ request });
        previous.headers.forEach((value, name) => {
          if (["cache-control", "expires", "pragma"].includes(name)) response.headers.set(name, value);
        });
        previous.cookies.getAll().forEach((cookie) => response.cookies.set(cookie));
        items.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
      },
    },
  });
  // Classroom computer: once the approved time is over, sign out before any page renders.
  // The database refuses the session as well (my_experience_roles), so this only tidies up.
  const classroomEnd = Number(request.cookies.get("savora_kelas_habis")?.value);
  if (classroomEnd && Date.now() >= classroomEnd) {
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
    const redirect = NextResponse.redirect(new URL("/masuk?jenjang=sd&galat=sesi-kelas", request.url));
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    request.cookies.getAll().filter((c) => c.name.startsWith("sb-")).forEach((c) => {
      if (!response.cookies.get(c.name)) redirect.cookies.set(c.name, "", { maxAge: 0, path: "/" });
    });
    redirect.cookies.set("savora_kelas_habis", "", { maxAge: 0, path: "/" });
    redirect.headers.set("Clear-Site-Data", '"cache", "storage"');
    redirect.headers.set("Cache-Control", "no-store");
    return redirect;
  }
  const { data } = await supabase.auth.getUser();
  // Signed-in pages must never be stored by the browser or shared caches (Back after logout).
  if (data.user) response.headers.set("Cache-Control", "private, no-store, max-age=0");
  // Right after sign-out, ask the browser to drop cached pages and site storage (shared computers).
  // Cookies are kept so a registered family device stays registered.
  if (["/", "/app", "/portal", "/masuk"].includes(request.nextUrl.pathname) && request.nextUrl.searchParams.get("keluar") === "1") {
    response.headers.set("Clear-Site-Data", '"cache", "storage"');
    response.headers.set("Cache-Control", "no-store");
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest/|sw\\.js|offline\\.html|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
