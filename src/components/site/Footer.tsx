import { ArrowUp } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import logo from "@/assets/prochimps-logo-light.png.asset.json";
import { siteConfigQuery } from "@/lib/site-config";

type FooterLink = { label: string; to: string; slug?: string };

const columns: { title: string; links: FooterLink[] }[] = [
  {
    title: "Get to Know Us",
    links: [
      { label: "About ProChimps", to: "/about" },
      { label: "Careers", to: "/careers" },
      { label: "Contact support", to: "/contact" },
    ],
  },
  {
    title: "Shop With Us",
    links: [
      { label: "Today's Deals", to: "/deals" },
      { label: "Clearance", to: "/clearance" },
      { label: "Installation service", to: "/installation" },
    ],
  },
  {
    title: "Let Us Help You",
    links: [
      { label: "Delivery & installation", to: "/delivery" },
      { label: "Returns & warranty", to: "/returns" },
      { label: "Privacy policy", to: "/privacy" },
      { label: "Terms of service", to: "/terms" },
    ],
  },
];

export function Footer() {
  const rooms = useQuery(siteConfigQuery()).data?.pages.rooms ?? [];

  return (
    <footer className="mt-6">
      <button
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className="flex w-full items-center justify-center gap-2 bg-ink-2 py-3 text-sm font-medium text-ink-foreground hover:bg-ink"
      >
        <ArrowUp className="h-4 w-4" aria-hidden /> Back to top
      </button>
      <div className="bg-ink text-ink-foreground">
        <div className="mx-auto grid max-w-[1500px] grid-cols-2 gap-6 px-4 py-10 sm:px-6 lg:grid-cols-4">
          {columns.map((col) => (
            <div key={col.title} className="min-w-0">
              <h3 className="text-sm font-bold">{col.title}</h3>
              <ul className="mt-3 space-y-2 text-sm text-white/70">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link to={l.to} className="hover:text-white hover:underline">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {rooms.length > 0 && (
            <div className="min-w-0">
              <h3 className="text-sm font-bold">Shop by Room</h3>
              <ul className="mt-3 space-y-2 text-sm text-white/70">
                {rooms.map((r) => (
                  <li key={r.id}>
                    <Link
                      to="/c/$slug"
                      params={{ slug: r.handle }}
                      className="hover:text-white hover:underline"
                    >
                      {r.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-[1500px] flex-col items-center gap-2 px-4 py-6 text-center text-xs text-white/60">
            <img
              src={logo.url}
              alt="ProChimps"
              width={150}
              height={47}
              loading="lazy"
              className="h-7 w-auto"
            />
            <p>
              info@prochimps.com · (+356) 99785765 · 193, Triq Misraħ il-Barrieri, Santa Venera,
              Malta
            </p>
            <p>© {new Date().getFullYear()} ProChimps® — Electronics &amp; Furniture.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
