import { Link } from "@tanstack/react-router";
import { ShoppingBasket } from "lucide-react";
import { toast } from "sonner";
import {
  discountPercent,
  firstAvailableVariant,
  formatMoney,
  type Product,
} from "@/lib/shopify";
import { useCartStore } from "@/stores/cartStore";
import { trackAddToCart } from "@/lib/analytics";

export function ProductCard({ p, full = false }: { p: Product; full?: boolean }) {
  const addItem = useCartStore((s) => s.addItem);
  const off = discountPercent(p);
  const variant = firstAvailableVariant(p);

  async function quickAdd() {
    if (!variant) return;
    await addItem(variant.id, 1);
    trackAddToCart({
      id: variant.id,
      name: p.title,
      price: variant.price,
      currency: p.currency,
      quantity: 1,
      brand: p.vendor,
      variant: variant.title,
      category: p.productType,
    });
    toast.success("Added to cart", { description: p.title });
  }


  return (
    <article
      className={`group flex flex-col bg-background p-3 shadow-card transition-shadow hover:shadow-lg ${
        full ? "h-full w-full" : "w-[168px] shrink-0 sm:w-[210px]"
      }`}
    >
      <div className="relative overflow-hidden bg-surface">
        {off > 0 && (
          <span className="absolute left-1.5 top-1.5 z-10 rounded bg-deal px-1.5 py-0.5 text-[10px] font-bold text-brand-foreground">
            -{off}%
          </span>
        )}
        <button
          aria-label="Add to cart"
          disabled={!p.available || !variant}
          onClick={() => void quickAdd()}
          className="absolute right-1.5 top-1.5 z-10 grid h-8 w-8 place-items-center rounded-full bg-brand-gradient text-brand-foreground shadow-card transition-transform active:scale-90 disabled:opacity-40"
        >
          <ShoppingBasket className="h-4 w-4" aria-hidden />
        </button>
        <Link to="/p/$id" params={{ id: p.handle }} aria-label={p.title}>
          <img
            src={p.image ?? ""}
            alt={p.title}
            width={512}
            height={512}
            loading="lazy"
            decoding="async"
            className="aspect-square w-full object-contain transition-transform duration-300 group-hover:scale-105"
          />
        </Link>
      </div>
      <Link
        to="/p/$id"
        params={{ id: p.handle }}
        className="mt-2 line-clamp-2 text-sm font-medium leading-snug hover:text-brand hover:underline"
      >
        {p.title}
      </Link>
      {p.vendor && (
        <p className="mt-1 truncate text-xs text-muted-foreground">{p.vendor}</p>
      )}
      <div className="mt-auto flex flex-wrap items-baseline gap-1.5 pt-1">
        <span className="text-base font-black text-deal">
          {formatMoney(p.price, p.currency)}
        </span>
        {p.compareAt && (
          <span className="text-xs text-muted-foreground line-through">
            {formatMoney(p.compareAt, p.currency)}
          </span>
        )}
      </div>
      <p className="mt-0.5 text-xs font-bold text-brand">
        {p.available ? "In stock" : "Out of stock"}
      </p>
      <button
        disabled={!p.available || !variant}
        onClick={() => void quickAdd()}
        className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-full bg-brand-gradient py-2 text-xs font-bold text-brand-foreground transition-transform hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <ShoppingBasket className="h-3.5 w-3.5" aria-hidden />
        {p.available ? "Add to cart" : "Sold out"}
      </button>
    </article>
  );
}
