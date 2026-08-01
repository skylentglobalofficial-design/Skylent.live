import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Receipt } from "lucide-react";
import { api } from "@/lib/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type Purchase = {
  id: string;
  type: string;
  title: string;
  amountInr: number;
  status: string;
  paidAt: string;
  reference?: string;
};

export default function PurchaseHistory() {
  const [items, setItems] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const { data } = await api.get("/purchases/me");
        setItems(Array.isArray(data) ? data : []);
      } catch (error: any) {
        toast.error(
          error.response?.data?.message || "Failed to load purchases"
        );
        setItems([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Purchase History
        </h1>
        <p className="mt-1 text-sm text-muted-foreground sm:text-base">
          Payments for webinars and programs linked to your account
        </p>
      </div>

      <Card className="border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-foreground">
            <Receipt className="h-5 w-5 text-[#ff8068]" />
            Transactions
          </CardTitle>
          <CardDescription>Most recent first</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Loading…
            </p>
          ) : items.length === 0 ? (
            <p className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
              No purchases yet.
            </p>
          ) : (
            <div className="space-y-2">
              {items.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="font-medium">{p.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {p.type} ·{" "}
                      {p.paidAt
                        ? new Date(p.paidAt).toLocaleString()
                        : "—"}
                      {p.reference ? ` · ${p.reference}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="capitalize">
                      {String(p.status).replace(/_/g, " ").toLowerCase()}
                    </Badge>
                    <p className="font-semibold tabular-nums">
                      ₹{Number(p.amountInr || 0).toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
