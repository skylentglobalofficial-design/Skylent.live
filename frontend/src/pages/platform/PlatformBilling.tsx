import { useEffect, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { IndianRupee, Layers, Receipt } from "lucide-react";

type Overview = {
  activePlans: number;
  collectedRevenue: number | string;
  invoicesByStatus: Array<{ status: string; _count: { _all: number }; _sum: { amount: number | null } }>;
  subscriptionsByStatus: Array<{ status: string; _count: { _all: number } }>;
};

type Org = {
  id: string;
  name: string;
  slug: string;
  subscriptionStatus: string;
  isActive: boolean;
};

export default function PlatformBilling() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const [ov, orgRes] = await Promise.all([
          api.get("/billing/overview"),
          api.get("/organizations"),
        ]);
        setOverview(ov.data);
        const list = Array.isArray(orgRes.data) ? orgRes.data : orgRes.data?.data || [];
        setOrgs(list);
      } catch {
        toast.error("Failed to load billing overview");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const collected = Number(overview?.collectedRevenue ?? 0);
  const pending = (overview?.invoicesByStatus || [])
    .filter((r) => r.status === "PENDING" || r.status === "OVERDUE")
    .reduce((sum, r) => sum + Number(r._sum?.amount || 0), 0);

  return (
    <div className="space-y-6 p-6 md:p-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Platform billing</h1>
        <p className="text-muted-foreground">
          Subscription plans, invoice health, and tenant payment structure.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Collected revenue</CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? "…" : `₹${collected.toLocaleString("en-IN")}`}
            </div>
            <p className="text-xs text-muted-foreground">Successful payment transactions</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pending / overdue</CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {loading ? "…" : `₹${pending.toLocaleString("en-IN")}`}
            </div>
            <p className="text-xs text-muted-foreground">Unpaid platform invoices</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active plans</CardTitle>
            <Layers className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? "…" : overview?.activePlans ?? 0}</div>
            <p className="text-xs text-muted-foreground">Subscription products available</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Invoices by status</CardTitle>
            <CardDescription>Platform subscription invoices across tenants</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {(overview?.invoicesByStatus || []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No invoices yet.</p>
            ) : (
              overview?.invoicesByStatus.map((row) => (
                <div key={row.status} className="flex items-center justify-between border-b py-2 text-sm">
                  <Badge variant="secondary">{row.status}</Badge>
                  <span>
                    {row._count._all} · ₹{Number(row._sum?.amount || 0).toLocaleString("en-IN")}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Subscriptions by status</CardTitle>
            <CardDescription>Organization subscription lifecycle</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {(overview?.subscriptionsByStatus || []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No subscriptions yet.</p>
            ) : (
              overview?.subscriptionsByStatus.map((row) => (
                <div key={row.status} className="flex items-center justify-between border-b py-2 text-sm">
                  <Badge variant="outline">{row.status}</Badge>
                  <span>{row._count._all}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tenants</CardTitle>
          <CardDescription>Open a tenant to inspect fee structures and invoices in detail.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tenant</TableHead>
                <TableHead>Access</TableHead>
                <TableHead>Subscription</TableHead>
                <TableHead className="text-right">Billing</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orgs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-20 text-center text-muted-foreground">
                    No tenants found.
                  </TableCell>
                </TableRow>
              ) : (
                orgs.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-medium">
                      <Link className="text-primary hover:underline" to={`/platform/colleges/${o.slug}`}>
                        {o.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant={o.isActive ? "default" : "destructive"}>
                        {o.isActive ? "Active" : "Suspended"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{o.subscriptionStatus}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Link
                        className="text-sm text-primary hover:underline"
                        to={`/platform/colleges/${o.slug}?tab=billing`}
                      >
                        View records
                      </Link>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
