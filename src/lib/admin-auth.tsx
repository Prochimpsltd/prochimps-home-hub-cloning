import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  SUPER_ADMIN_EMAIL,
  isSuperAdmin,
  supabaseAuth,
} from "@/integrations/supabase/auth-client";

export { SUPER_ADMIN_EMAIL, isSuperAdmin };

export type AdminAuth = {
  ready: boolean;
  session: Session | null;
  email: string | null;
  authorized: boolean;
  sendOtp: () => Promise<void>;
  verifyOtp: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
};

/** Temporary manual passcode so the panel can be opened without email OTP. */
const MANUAL_OTP = "373819";
const MANUAL_KEY = "prochimps.admin.manual";

export function useAdminAuth(): AdminAuth {
  const [session, setSession] = useState<Session | null>(null);
  const [manual, setManual] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    if (typeof window !== "undefined" && localStorage.getItem(MANUAL_KEY) === "1") {
      setManual(true);
    }
    const { data: sub } = supabaseAuth.auth.onAuthStateChange((_event, s) => {
      if (active) setSession(s);
    });

    // Accept a magic-link callback too (some inboxes / templates only send a
    // link instead of a numeric code).
    const consumeUrlSession = async () => {
      if (typeof window === "undefined") return;
      const url = new URL(window.location.href);
      const hash = new URLSearchParams(url.hash.replace(/^#/, ""));
      const accessToken = hash.get("access_token");
      const refreshToken = hash.get("refresh_token");
      const tokenHash = url.searchParams.get("token_hash");
      const code = url.searchParams.get("code");
      try {
        if (accessToken && refreshToken) {
          await supabaseAuth.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
        } else if (tokenHash) {
          await supabaseAuth.auth.verifyOtp({ token_hash: tokenHash, type: "email" });
        } else if (code) {
          await supabaseAuth.auth.exchangeCodeForSession(code);
        } else {
          return;
        }
        window.history.replaceState({}, "", url.pathname);
      } catch {
        /* fall through to normal sign-in UI */
      }
    };

    void consumeUrlSession()
      .then(() => supabaseAuth.auth.getSession())
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session);
        setReady(true);
      });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const sendOtp = useCallback(async () => {
    const { error } = await supabaseAuth.auth.signInWithOtp({
      email: SUPER_ADMIN_EMAIL,
      options: {
        shouldCreateUser: true,
        emailRedirectTo:
          typeof window !== "undefined" ? `${window.location.origin}/admin` : "/admin",
      },
    });
    if (error) throw error;
  }, []);


  const verifyOtp = useCallback(async (input: string) => {
    const raw = input.trim();
    // Manual passcode fallback (stays signed in on this device until sign out).
    if (raw === MANUAL_OTP) {
      if (typeof window !== "undefined") localStorage.setItem(MANUAL_KEY, "1");
      setManual(true);
      return;
    }
    // Allow pasting the full sign-in link from the email as well as a code.
    const hashMatch = raw.match(/token_hash=([^&\s]+)/) ?? raw.match(/[?&]token=([^&\s]+)/);
    const { data, error } = hashMatch
      ? await supabaseAuth.auth.verifyOtp({ token_hash: hashMatch[1] ?? "", type: "email" })
      : await supabaseAuth.auth.verifyOtp({ email: SUPER_ADMIN_EMAIL, token: raw, type: "email" });
    if (error) throw error;
    setSession(data.session);
  }, []);


  const signOut = useCallback(async () => {
    if (typeof window !== "undefined") localStorage.removeItem(MANUAL_KEY);
    setManual(false);
    await supabaseAuth.auth.signOut();
    setSession(null);
  }, []);

  const email = session?.user.email ?? (manual ? SUPER_ADMIN_EMAIL : null);

  return {
    ready,
    session,
    email,
    authorized: manual || (!!session && isSuperAdmin(email)),
    sendOtp,
    verifyOtp,
    signOut,
  };
}
