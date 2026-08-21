/** Remembers checkout details on the customer's device + session. */
export type CheckoutDetails = {
  email: string;
  firstName: string;
  lastName: string;
  dialCode: string;
  phoneLocal: string;
  building: string;
  street: string;
  area: string;
  postcode: string;
  notes: string;
};

export const EMPTY_DETAILS: CheckoutDetails = {
  email: "",
  firstName: "",
  lastName: "",
  dialCode: "+356",
  phoneLocal: "",
  building: "",
  street: "",
  area: "",
  postcode: "",
  notes: "",
};

const KEY = "prochimps.checkout.details";
const SESSION_KEY = "prochimps.session.id";

export function getSessionId(): string {
  if (typeof window === "undefined") return "server";
  try {
    let id = window.sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = crypto.randomUUID();
      window.sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return "unknown";
  }
}

export function loadDetails(): CheckoutDetails {
  if (typeof window === "undefined") return EMPTY_DETAILS;
  try {
    const raw = window.localStorage.getItem(KEY) ?? window.sessionStorage.getItem(KEY);
    if (!raw) return EMPTY_DETAILS;
    return { ...EMPTY_DETAILS, ...(JSON.parse(raw) as Partial<CheckoutDetails>) };
  } catch {
    return EMPTY_DETAILS;
  }
}

export function saveDetails(details: CheckoutDetails) {
  try {
    const raw = JSON.stringify(details);
    window.localStorage.setItem(KEY, raw);
    window.sessionStorage.setItem(KEY, raw);
  } catch {
    /* ignore */
  }
}

/** Shopify-ready E.164 phone: +35699123456 */
export function toE164(local: string, dial = "+356") {
  const digits = local.replace(/\D/g, "");
  if (!digits) return "";
  if (local.trim().startsWith("+")) return `+${local.replace(/\D/g, "")}`;
  return `${dial}${digits}`;
}
