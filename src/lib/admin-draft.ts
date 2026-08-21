import type { SiteConfig } from "./site-config";
import { normalizeConfig } from "./site-config";

/**
 * The admin's in-progress edits are mirrored to this device immediately, so a
 * refresh (or an accidental tab close) never loses an uploaded banner.
 */
const DRAFT_KEY = "prochimps.admin.home-draft";

export function readLocalDraft(): SiteConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    return normalizeConfig(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function writeLocalDraft(config: SiteConfig) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(config));
  } catch {
    /* storage full / private mode — autosave to the database still runs */
  }
}

export function clearLocalDraft() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    /* ignore */
  }
}
