import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Loader2, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatMoney } from "@/lib/shopify";

export const Route = createFileRoute("/admin/orders")({
  ssr: false,
  component: AdminOrders,
});

type OrderRow = {
  id: string;
  created_at: string;
  order_number: string;
  customer_name: string | null;
  email: string;
  phone: string | null;
  total_amount: number | null;
  amount_paid: number | null;
  currency: string | null;
  payment_status: string | null;
  shopify_order_id: string | null;
  shopify_sync_error: string | null;
  items: Array<{ title: string; quantity: number }> | null;
};

const badge: Record<string, string> = {
  paid: "bg-brand/10 text-brand",
  partially_paid: "bg-amber-500/10 text-amber-600",
  pending: "bg-muted text-muted-foreground",
};

function AdminOrders() {
  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select(
          "id, created_at, order_number, customer_name, email, phone, total_amount, amount_paid, currency, payment_status, shopify_order_id, shopify_sync_error, items",
        )
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as OrderRow[];
    },
  });

  return (
    <div className="animate-fade-in space-y-3">
      <div className="flex items-center gap-2">
        <h1 className="text-lg font-black">Orders</h1>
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
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading orders…
        </div>
      ) : isError ? (
        <p className="rounded-xl bg-destructive/10 p-4 text-sm font-bold text-destructive">
          Could not load orders. Make sure the latest schema.sql has been run.
        </p>
      ) : (data ?? []).length === 0 ? (
        <p className="rounded-xl bg-background p-6 text-sm text-muted-foreground shadow-card">
          No orders yet.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl bg-background shadow-card">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-border bg-surface text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2.5">Order</th>
                <th className="px-3 py-2.5">Customer</th>
                <th className="px-3 py-2.5">Phone</th>
                <th className="px-3 py-2.5">Items</th>
                <th className="px-3 py-2.5">Amount</th>
                <th className="px-3 py-2.5">Payment</th>
                <th className="px-3 py-2.5">Shopify</th>
              </tr>
            </thead>
            <tbody>
              {(data ?? []).map((o) => (
                <tr key={o.id} className="border-b border-border/70 align-top last:border-0">
                  <td className="px-3 py-3">
                    <p className="font-bold">{o.order_number}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {new Date(o.created_at).toLocaleString("en-MT")}
                    </p>
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-medium">{o.customer_name || "—"}</p>
                    <p className="text-[11px] text-muted-foreground">{o.email}</p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">{o.phone || "—"}</td>
                  <td className="px-3 py-3">
                    <ul className="space-y-0.5 text-[12px]">
                      {(o.items ?? []).map((it, i) => (
                        <li key={i} className="line-clamp-1">
                          {it.quantity} × {it.title}
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 font-bold">
                    {formatMoney(o.amount_paid ?? o.total_amount ?? 0, o.currency ?? "EUR")}
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        badge[o.payment_status ?? "pending"] ?? badge["pending"]
                      }`}
                    >
                      {(o.payment_status ?? "pending").replace("_", " ")}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-[12px]">
                    {o.shopify_order_id ? (
                      <span className="font-bold text-brand">Synced</span>
                    ) : (
                      <span className="flex items-start gap-1 text-muted-foreground">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                        {o.shopify_sync_error ? o.shopify_sync_error.slice(0, 60) : "Not synced"}
                      </span>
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
