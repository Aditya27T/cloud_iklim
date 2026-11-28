import { createClient } from "@supabase/supabase-js";

// Hanya untuk dipakai di server (API route). Memakai service role key, jadi
// JANGAN pernah import file ini dari komponen "use client".
export function supabaseServer() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY belum diisi di .env.local",
    );
  }
  return createClient(url, key, { auth: { persistSession: false } });
}
