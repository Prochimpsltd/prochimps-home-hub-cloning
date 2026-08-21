import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatMoney } from "@/lib/shopify";

export const Route = createFileRoute("/admin/abandoned")({
  ssr: false,
  component: AdminAbandoned,
});

type Row = {
  id: string;
  created_at: string;
  updated_at: string;
  email: string | null;
  phone: string | null;
  customer_name: string | null;
  stage: string | null;
  recovered: boolean;
  total_amount: number | null;
  currency: string | null;
  address: { street?: string; area?: string; postcode?: string } | null;
  items: Array<{ title: string; quantity: number }> | null;
  shopify_checkout_url: string | null;
};

function AdminAbandoned() {
  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ["admin-abandoned"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("abandoned_checkouts")
        .select(
          "id, created_at, updated_at, email, phone, customer_name, stage, recovered, total_amount, currency, address, items, shopify_checkout_url",
        )
        .eq("recovered", false)
        .order("updated_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });

  return (
    <div className="animate-fade-in space-y-3">
      <div className="flex items-center gap-2">
        <h1 className="text-lg font-black">Abandoned checkouts</h1>
        <button
          onClick={() => void refetch()}
          className="ml-auto flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-bold hover:bg-surface"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRefetching ? "animate-spin" : ""}`} aria-hidden />
          Refresh
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 rounded-xl bg-background p-6 text-sm text-muted-foreground shadow-card">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading…
        </div>
      ) : isError ? (
        <p className="rounded-xl bg-destructive/10 p-4 text-sm font-bold text-destructive">
          Could not load abandoned checkouts. Run the latest schema.sql first.
        </p>
      ) : (data ?? []).length === 0 ? (
        <p className="rounded-xl bg-background p-6 text-sm text-muted-foreground shadow-card">
          No abandoned checkouts right now.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl bg-background shadow-card">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-border bg-surface text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2.5">Last activity</th>
                <th className="px-3 py-2.5">Customer</th>
                <th className="px-3 py-2.5">Phone</th>
                <th className="px-3 py-2.5">Address</th>
                <th className="px-3 py-2.5">Items</th>
                <th className="px-3 py-2.5">Value</th>
                <th className="px-3 py-2.5">Stage</th>
                <th className="px-3 py-2.5">Recover</th>
              </tr>
            </thead>
            <tbody>
              {(data ?? []).map((r) => (
                <tr key={r.id} className="border-b border-border/70 align-top last:border-0">
                  <td className="whitespace-nowrap px-3 py-3 text-[12px]">
                    {new Date(r.updated_at).toLocaleString("en-MT")}
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-medium">{r.customer_name || "—"}</p>
                    <p className="text-[11px] text-muted-foreground">{r.email || "no email"}</p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">{r.phone || "—"}</td>
                  <td className="px-3 py-3 text-[12px]">
                    {[r.address?.street, r.address?.area, r.address?.postcode]
                      .filter(Boolean)
                      .join(", ") || "—"}
                  </td>
                  <td className="px-3 py-3">
                    <ul className="space-y-0.5 text-[12px]">
                      {(r.items ?? []).map((it, i) => (
                        <li key={i} className="line-clamp-1">
                          {it.quantity} × {it.title}
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 font-bold">
                    {formatMoney(r.total_amount ?? 0, r.currency ?? "EUR")}
                  </td>
                  <td className="px-3 py-3 text-[12px] capitalize">{r.stage ?? "details"}</td>
                  <td className="px-3 py-3 text-[12px]">
                    {r.shopify_checkout_url ? (
                      <a
                        href={r.shopify_checkout_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-link hover:underline"
                      >
                        Shopify checkout
                      </a>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
