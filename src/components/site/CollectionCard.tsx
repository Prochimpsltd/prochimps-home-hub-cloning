import type { CollectionInfo } from "@/lib/shopify";
import type { HomeCard } from "@/lib/site-config";
import { SmartLink } from "./SmartLink";

type Resolved = Record<string, CollectionInfo & { productCount: number }>;

type Tile = {
  handle: string;
  title: string;
  image: string;
  href: string;
  target: "same" | "new";
};

export function CollectionCard({ card, resolved }: { card: HomeCard; resolved: Resolved }) {
  if (!card.visible) return null;

  const tiles: Tile[] = card.tiles
    .map((t) => {
      const live = resolved[t.handle];
      const image = t.image ?? live?.image;
      const title = t.title ?? live?.title ?? "";
      if (!image || !title) return null;
      return {
        handle: t.handle,
        title,
        image,
        href: t.href ?? (t.handle ? `/c/${t.handle}` : "/departments"),
        target: t.target ?? "same",
      } satisfies Tile;
    })
    .filter((t): t is Tile => !!t);

  if (tiles.length === 0) return null;

  const seeAllHref = card.href ?? (card.handle ? `/c/${card.handle}` : tiles[0]!.href);
  const single = card.layout === "single" || tiles.length === 1;

  return (
    <article className="flex flex-col bg-background p-4 shadow-card transition-shadow hover:shadow-lg">
      <h2 className="text-lg font-bold leading-tight text-foreground sm:text-xl">{card.title}</h2>

      {single ? (
        <SmartLink
          href={tiles[0]!.href}
          target={tiles[0]!.target}
          className="group mt-3 flex-1"
        >
          <div className="overflow-hidden bg-surface">
            <img
              src={tiles[0]!.image}
              alt={tiles[0]!.title}
              width={512}
              height={512}
              loading="lazy"
              decoding="async"
              className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>
          <p className="mt-2 text-sm font-medium">{tiles[0]!.title}</p>
        </SmartLink>
      ) : (
        <div className="mt-3 grid flex-1 grid-cols-2 gap-3">
          {tiles.slice(0, 4).map((t) => (
            <SmartLink key={t.handle} href={t.href} target={t.target} className="group text-left">
              <div className="overflow-hidden bg-surface">
                <img
                  src={t.image}
                  alt={t.title}
                  width={512}
                  height={512}
                  loading="lazy"
                  decoding="async"
                  className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <p className="mt-1.5 line-clamp-1 text-xs text-muted-foreground">{t.title}</p>
            </SmartLink>
          ))}
        </div>
      )}

      <SmartLink
        href={seeAllHref}
        target={card.target}
        className="mt-3 self-start text-sm font-medium text-link hover:text-brand hover:underline"
      >
        {card.linkLabel}
      </SmartLink>
    </article>
  );
}
