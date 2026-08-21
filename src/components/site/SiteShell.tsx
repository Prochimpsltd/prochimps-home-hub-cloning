import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Header } from "./Header";
import { Footer } from "./Footer";

export type Crumb = { label: string; to?: string; params?: Record<string, string> };

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="no-scrollbar flex items-center gap-1 overflow-x-auto text-xs text-muted-foreground">
        <li>
          <Link to="/" className="hover:text-brand hover:underline">
            Home
          </Link>
        </li>
        {items.map((c) => (
          <li key={c.label} className="flex items-center gap-1 whitespace-nowrap">
            <ChevronRight className="h-3 w-3 shrink-0" aria-hidden />
            {c.to ? (
              <Link
                to={c.to}
                params={c.params as never}
                className="hover:text-brand hover:underline"
              >
                {c.label}
              </Link>
            ) : (
              <span className="font-medium text-foreground">{c.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function SiteShell({
  children,
  crumbs,
}: {
  children: ReactNode;
  crumbs?: Crumb[];
}) {
  return (
    <div className="min-h-screen bg-surface text-foreground">
      <Header />
      <main className="mx-auto max-w-[1500px] px-2 pb-8 sm:px-4">
        {crumbs && crumbs.length > 0 && (
          <div className="py-3">
            <Breadcrumbs items={crumbs} />
          </div>
        )}
        <div className="animate-fade-in">{children}</div>
      </main>
      <Footer />
    </div>
  );
}

export function SectionTitle({
  title,
  sub,
  action,
}: {
  title: string;
  sub?: string;
  action?: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
      <div className="min-w-0">
        <h2 className="text-xl font-black leading-tight sm:text-2xl">{title}</h2>
        {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
      </div>
      {action}
    </div>
  );
}
