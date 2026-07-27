import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type OrgOption = { id: string; name: string; slug: string };

type ActivityLog = {
  id: string;
  action: string;
  details?: string | null;
  createdAt: string;
  user?: { name?: string; email?: string; role?: string };
  organization?: { id: string; name: string; slug: string } | null;
};

export default function PlatformActivityLogs() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [orgs, setOrgs] = useState<OrgOption[]>([]);
  const [orgFilter, setOrgFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/organizations")
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
        setOrgs(list);
      })
      .catch(() => toast.error("Failed to load tenants"));
  }, []);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams({ limit: "80" });
        if (orgFilter !== "all") params.set("organizationId", orgFilter);
        const { data } = await api.get(`/activity-logs?${params.toString()}`);
        const rows = Array.isArray(data) ? data : data?.data || data || [];
        setLogs(Array.isArray(rows) ? rows : []);
      } catch {
        toast.error("Failed to load activity logs");
        setLogs([]);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, [orgFilter]);

  return (
    <div className="space-y-6 p-6 md:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Platform activity</h1>
          <p className="text-muted-foreground">
            Cross-tenant audit log. Filter by institute or view all activity.
          </p>
        </div>
        <div className="w-full sm:w-64">
          <Select value={orgFilter} onValueChange={setOrgFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All tenants" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All tenants</SelectItem>
              {orgs.map((o) => (
                <SelectItem key={o.id} value={o.id}>
                  {o.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent events</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Action</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Tenant</TableHead>
                <TableHead>Details</TableHead>
                <TableHead>Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    Loading logs...
                  </TableCell>
                </TableRow>
              ) : logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                    No activity recorded yet.
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>
                      <Badge variant="secondary">{log.action}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-medium">{log.user?.name || "—"}</div>
                      <div className="text-xs text-muted-foreground">{log.user?.email}</div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {log.organization?.name || "Platform"}
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-sm text-muted-foreground">
                      {log.details || "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {new Date(log.createdAt).toLocaleString()}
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
