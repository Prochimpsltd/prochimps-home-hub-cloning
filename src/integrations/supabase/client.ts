import { createClient } from "@supabase/supabase-js";

/**
 * ProChimps uses an external (self-managed) Supabase project.
 * Both values below are publishable/browser-safe by design.
 * They can be overridden with VITE_ env vars if the project ever moves.
 */
export const SUPABASE_URL =
  import.meta.env['VITE_SUPABASE_URL'] ?? "https://arkvxmkxzcawfudcscmx.supabase.co";

export const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'] ??
  "sb_publishable_ChU6tEBkycVJ6LTKZHDY1w_6VWL4FEH";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
  global: {
    headers: { "x-application-name": "prochimps-web" },
  },
});
