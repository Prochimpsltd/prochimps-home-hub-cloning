import { createClient } from "@supabase/supabase-js";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./client";

/**
 * Separate client used ONLY by the super-admin panel.
 * It persists the session (and silently refreshes it), so the admin stays
 * logged in on this device/browser until they sign out themselves.
 */
export const supabaseAuth = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storageKey: "prochimps.admin.session",
  },
  global: {
    headers: { "x-application-name": "prochimps-admin" },
  },
});

export const SUPER_ADMIN_EMAIL = "prashant.berich@gmail.com";

export function isSuperAdmin(email: string | null | undefined) {
  return (email ?? "").trim().toLowerCase() === SUPER_ADMIN_EMAIL;
}
