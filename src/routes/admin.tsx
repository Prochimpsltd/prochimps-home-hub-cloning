import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import {
  KeyRound,
  LayoutDashboard,
  ListTree,
  Loader2,
  LogOut,
  Mail,
  ShoppingBag,
  ShoppingCart,
} from "lucide-react";
import { SUPER_ADMIN_EMAIL, useAdminAuth } from "@/lib/admin-auth";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Super admin — ProChimps" },
      { name: "description", content: "ProChimps store administration." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminLayout,
});

const tabs = [
  { to: "/admin", label: "Home page edit", icon: LayoutDashboard, exact: true },
  { to: "/admin/menu", label: "Menu (ALL)", icon: ListTree, exact: false },
  { to: "/admin/orders", label: "Orders", icon: ShoppingBag, exact: false },
  {
    to: "/admin/abandoned",
    label: "Abandoned checkouts",
    icon: ShoppingCart,
    exact: false,
  },
];

function AdminLayout() {
  const auth = useAdminAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  if (!auth.ready) {
    return (
      <div className="grid min-h-screen place-items-center bg-surface">
        <Loader2 className="h-6 w-6 animate-spin text-brand" aria-hidden />
      </div>
    );
  }

  if (!auth.authorized) return <AdminLogin auth={auth} />;

  return (
    <div className="flex min-h-screen w-full bg-surface">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-border bg-background lg:flex">
        <div className="border-b border-border px-4 py-4">
          <p className="text-sm font-black">ProChimps admin</p>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{auth.email}</p>
        </div>
        <nav className="flex-1 p-2">
          {tabs.map((t) => {
            const active = t.exact ? pathname === t.to : pathname.startsWith(t.to);
            return (
              <Link
                key={t.to}
                to={t.to}
                className={`mb-1 flex items-center gap-2 rounded-md px-3 py-2 text-sm font-bold transition-colors ${
                  active ? "bg-brand/10 text-brand" : "text-foreground hover:bg-surface"
                }`}
              >
                <t.icon className="h-4 w-4" aria-hidden />
                {t.label}
              </Link>
            );
          })}
        </nav>
        <button
          onClick={() => void auth.signOut()}
          className="m-2 flex items-center gap-2 rounded-md px-3 py-2 text-sm font-bold text-muted-foreground hover:bg-surface"
        >
          <LogOut className="h-4 w-4" aria-hidden />
          Sign out
        </button>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex items-center gap-2 overflow-x-auto border-b border-border bg-background px-3 py-2 lg:hidden">
          {tabs.map((t) => {
            const active = t.exact ? pathname === t.to : pathname.startsWith(t.to);
            return (
              <Link
                key={t.to}
                to={t.to}
                className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold ${
                  active ? "bg-brand/10 text-brand" : "text-muted-foreground"
                }`}
              >
                {t.label}
              </Link>
            );
          })}
          <button
            onClick={() => void auth.signOut()}
            className="ml-auto whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold text-muted-foreground"
          >
            Sign out
          </button>
        </header>
        <main className="mx-auto max-w-5xl p-3 sm:p-5">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function AdminLogin({ auth }: { auth: ReturnType<typeof useAdminAuth> }) {
  const [stage, setStage] = useState<"request" | "verify">("verify");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const wrongAccount = !!auth.session && !auth.authorized;

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-surface px-4">
      <div className="w-full max-w-sm animate-fade-in rounded-xl bg-background p-6 shadow-card">
        <div className="grid h-11 w-11 place-items-center rounded-full bg-brand-gradient text-brand-foreground">
          <KeyRound className="h-5 w-5" aria-hidden />
        </div>
        <h1 className="mt-4 text-xl font-black">Super admin</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter your passcode, or email a one-time code / sign-in link to{" "}
          <span className="font-bold">{SUPER_ADMIN_EMAIL}</span>.
        </p>

        {wrongAccount && (
          <p className="mt-3 rounded-md bg-destructive/10 px-3 py-2 text-xs font-bold text-destructive">
            This account isn't the super admin. Sign out and try again.
          </p>
        )}

        {stage === "request" ? (
          <button
            disabled={busy}
            onClick={() =>
              void run(async () => {
                await auth.sendOtp();
                setNote(
                  "Sent — check your inbox. If the email only has a sign-in link, just click it (or paste it below).",
                );
                setStage("verify");
              })
            }
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-brand-gradient py-2.5 text-sm font-bold text-brand-foreground disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Mail className="h-4 w-4" aria-hidden />
            )}
            Email me a code
          </button>
        ) : (
          <form
            className="mt-5"
            onSubmit={(e) => {
              e.preventDefault();
              void run(() => auth.verifyOtp(code));
            }}
          >
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              autoComplete="one-time-code"
              placeholder="Enter passcode / code / sign-in link"
              className="w-full rounded-md border border-border bg-background px-3 py-2.5 text-center text-sm font-black outline-none focus:border-brand"
            />
            <button
              disabled={busy || code.trim().length < 6}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-brand-gradient py-2.5 text-sm font-bold text-brand-foreground disabled:opacity-60"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              Verify & sign in
            </button>
            <button
              type="button"
              onClick={() => void run(auth.sendOtp)}
              className="mt-2 w-full text-xs font-bold text-link hover:underline"
            >
              Email me a code instead
            </button>
          </form>
        )}

        {note && !error && <p className="mt-3 text-xs text-muted-foreground">{note}</p>}
        {error && <p className="mt-3 text-xs font-bold text-destructive">{error}</p>}
        {auth.session && (
          <button
            onClick={() => void auth.signOut()}
            className="mt-4 w-full text-xs font-bold text-muted-foreground hover:underline"
          >
            Sign out
          </button>
        )}
      </div>
    </div>
  );
}
