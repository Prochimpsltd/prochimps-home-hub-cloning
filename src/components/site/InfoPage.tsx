import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Mail, Phone, MapPin } from "lucide-react";
import { SiteShell } from "./SiteShell";

/** Shared layout for all editorial/policy pages so typography stays consistent. */
export function InfoPage({
  title,
  intro,
  crumb,
  image,
  imageAlt,
  children,
  aside,
}: {
  title: string;
  intro?: string;
  crumb: string;
  image?: string;
  imageAlt?: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <SiteShell crumbs={[{ label: crumb }]}>
      <div className="overflow-hidden bg-background shadow-card">
        {image && (
          <div className="relative">
            <img
              src={image}
              alt={imageAlt ?? title}
              width={1600}
              height={912}
              loading="lazy"
              className="h-40 w-full object-cover sm:h-56 lg:h-72"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/40 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
              <h1 className="text-2xl font-black text-ink-foreground sm:text-4xl">{title}</h1>
              {intro && (
                <p className="mt-1 max-w-2xl text-sm text-ink-foreground/85 sm:text-base">
                  {intro}
                </p>
              )}
            </div>
          </div>
        )}
        {!image && (
          <div className="p-4 sm:p-6">
            <h1 className="text-2xl font-black sm:text-3xl">{title}</h1>
            {intro && (
              <p className="mt-2 max-w-3xl text-sm text-muted-foreground sm:text-base">{intro}</p>
            )}
          </div>
        )}
      </div>

      <div
        className={`mt-3 grid gap-3 ${aside ? "lg:grid-cols-[minmax(0,1fr)_320px]" : ""}`}
      >
        <article className="prose-site bg-background p-4 shadow-card sm:p-6">{children}</article>
        {aside && <aside className="space-y-3">{aside}</aside>}
      </div>
    </SiteShell>
  );
}

export function InfoSection({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="mt-6 first:mt-0">
      <h2 className="text-lg font-black sm:text-xl">{heading}</h2>
      <div className="mt-2 space-y-3 text-[14px] leading-relaxed text-muted-foreground">
        {children}
      </div>
    </section>
  );
}

export function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul className="space-y-2">
      {items.map((it, i) => (
        <li key={i} className="flex gap-2">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
          <span className="min-w-0">{it}</span>
        </li>
      ))}
    </ul>
  );
}

/** Reusable contact card used as the aside on service pages. */
export function ContactCard() {
  return (
    <div className="rounded-lg bg-background p-4 shadow-card">
      <h2 className="text-[15px] font-black">Talk to us</h2>
      <p className="mt-1 text-[13px] text-muted-foreground">
        Our team answers every day — quotations, stock checks and after-sales support.
      </p>
      <a
        href="tel:+35699785765"
        className="mt-3 flex items-center gap-2 rounded-full bg-brand-gradient px-4 py-2.5 text-sm font-black text-brand-foreground transition-transform hover:opacity-90 active:scale-[0.98]"
      >
        <Phone className="h-4 w-4" aria-hidden /> (+356) 99785765
      </a>
      <a
        href="mailto:info@prochimps.com"
        className="mt-2 flex items-center gap-2 rounded-full border border-border px-4 py-2.5 text-sm font-bold hover:bg-surface"
      >
        <Mail className="h-4 w-4 text-brand" aria-hidden /> info@prochimps.com
      </a>
      <p className="mt-3 flex items-start gap-2 text-[12px] text-muted-foreground">
        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" aria-hidden />
        Service centre: 193, Triq Misraħ il-Barrieri, Santa Venera, Malta
      </p>
      <Link
        to="/contact"
        className="mt-3 block text-[13px] font-bold text-link hover:text-brand hover:underline"
      >
        More ways to reach us →
      </Link>
    </div>
  );
}
