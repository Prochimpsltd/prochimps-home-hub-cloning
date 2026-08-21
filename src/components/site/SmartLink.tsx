import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { LinkTarget } from "@/lib/site-config";

/**
 * Renders an internal router link (prefetched on intent) for app paths and a
 * plain anchor for external URLs / new-tab links.
 */
export function SmartLink({
  href,
  target = "same",
  className,
  children,
  ariaLabel,
  onClick,
}: {
  href: string;
  target?: LinkTarget;
  className?: string;
  children: ReactNode;
  ariaLabel?: string;
  onClick?: () => void;
}) {
  const external = /^https?:\/\//i.test(href) || href.startsWith("mailto:");

  if (external || target === "new") {
    return (
      <a
        href={href}
        className={className}
        aria-label={ariaLabel}
        onClick={onClick}
        {...(target === "new" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {children}
      </a>
    );
  }

  return (
    <Link to={href} className={className} aria-label={ariaLabel} onClick={onClick}>
      {children}
    </Link>
  );
}
