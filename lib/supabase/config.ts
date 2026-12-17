type ConfigResult =
  | { config: { url: string; key: string }; error: null }
  | { config: null; error: string };

export function validateSupabaseConfig(): ConfigResult {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) {
    return { config: null, error: "Konfigurasi Supabase belum lengkap: URL dan kunci publik diperlukan." };
  }

  try {
    const parsed = new URL(url);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname);
    if ((parsed.protocol !== "https:" && !(local && parsed.protocol === "http:")) || parsed.username || parsed.password || parsed.search || parsed.hash) {
      throw new Error();
    }
  } catch {
    return { config: null, error: "URL Supabase tidak valid. Gunakan HTTPS atau HTTP untuk localhost." };
  }

  let validKey = /^sb_publishable_[A-Za-z0-9_-]+$/.test(key);
  if (!validKey && /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(key)) {
    try {
      const payload = key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      validKey = JSON.parse(atob(payload)).role === "anon";
    } catch {
      validKey = false;
    }
  }
  if (!validKey) {
    return { config: null, error: "Kunci Supabase tidak valid. Gunakan kunci publik anon atau publishable, bukan kunci rahasia." };
  }
  return { config: { url, key }, error: null };
}

export function supabaseConfig() {
  return validateSupabaseConfig().config;
}
