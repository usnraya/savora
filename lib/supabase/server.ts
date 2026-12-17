import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseConfig } from "./config";

// Server Components cannot write cookies; the proxy handles refresh there.
export async function createSupabaseClient(writable = true) {
  const config = supabaseConfig();
  if (!config) return null;

  const cookieStore = await cookies();
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (items) => {
        if (writable) items.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
      },
    },
  });
}
