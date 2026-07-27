import { Link } from "react-router";
import {
  Building,
  IndianRupee,
  Activity,
  Users,
  GraduationCap,
  UsersRound,
  BookOpen,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export type SuperAdminDashboardData = {
  stats: {
    totalColleges: number;
    activeColleges: number;
    totalPendingRevenue: number;
    totalStudents: number;
    totalFaculty: number;
    totalAdmins: number;
    totalCourses: number;
    activeFeeStructures?: number;
    tenantsWithFeeStructure?: number;
    tenantsMissingFeeStructure?: number;
  };
  colleges: Array<{
    id: string;
    name: string;
    slug: string;
    subscriptionStatus: string;
    isActive: boolean;
    students: number;
    faculty: number;
    pendingPayment: number;
    feeStructureMaintained?: boolean;
  }>;
  recentActivity?: Array<{
    id: string;
    action: string;
    details?: string | null;
    createdAt: string;
    user?: { name?: string; email?: string };
    organization?: { name?: string; slug?: string } | null;
  }>;
};

export function SuperAdminHome({ data }: { data?: SuperAdminDashboardData }) {
  if (!data || !data.stats) {
    return null;
  }

  const { stats, colleges, recentActivity = [] } = data;

  return (
    <div className="flex-1 space-y-6 p-4 sm:p-6 md:p-8 pt-4 sm:pt-6 bg-background min-h-screen">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 sm:p-6 bg-card rounded-2xl border shadow-sm border-blue-500/20">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">
            Platform overview
          </h2>
          <p className="text-blue-600 dark:text-blue-400 font-medium mt-1">
            Cross-tenant stats, billing health, and recent activity.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm" size="sm">
            <Link to="/platform/colleges">Manage tenants</Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="border-blue-500/30 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10">
            <Link to="/platform/billing">Billing</Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="border-blue-500/30 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10">
            <Link to="/platform/activity-logs">Activity logs</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-blue-500/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total tenants</CardTitle>
            <Building className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalColleges}</div>
            <p className="text-xs text-muted-foreground">
              {stats.activeColleges} active on the platform
            </p>
          </CardContent>
        </Card>

        <Card className="border-blue-500/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending revenue</CardTitle>
            <IndianRupee className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ₹{Number(stats.totalPendingRevenue || 0).toLocaleString("en-IN")}
            </div>
            <p className="text-xs text-muted-foreground">Unpaid platform invoices</p>
          </CardContent>
        </Card>

        <Card className="border-blue-500/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Fee structure coverage</CardTitle>
            <Activity className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.tenantsWithFeeStructure ?? 0}
              <span className="text-base font-normal text-muted-foreground">
                {" "}
                / {stats.totalColleges}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {(stats.tenantsMissingFeeStructure ?? 0) > 0 ? (
                <span className="text-orange-600 font-medium">
                  {stats.tenantsMissingFeeStructure} tenants missing fee setup
                </span>
              ) : (
                "All tenants have active fee structures"
              )}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <MiniStat title="Students" value={stats.totalStudents} icon={Users} />
        <MiniStat title="Faculty" value={stats.totalFaculty} icon={GraduationCap} />
        <MiniStat title="Org admins" value={stats.totalAdmins} icon={UsersRound} />
        <MiniStat title="Courses" value={stats.totalCourses} icon={BookOpen} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3 border-blue-500/10">
          <CardHeader>
            <CardTitle>Tenants</CardTitle>
            <CardDescription>
              Stats per institute — open a tenant to assign roles, view logs, or check billing.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border bg-background overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>College</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-center">Students</TableHead>
                    <TableHead className="text-center">Faculty</TableHead>
                    <TableHead>Fees setup</TableHead>
                    <TableHead className="text-right">Pending</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {colleges.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                        No colleges are currently listed.
                      </TableCell>
                    </TableRow>
                  ) : (
                    colleges.map((college) => (
                      <TableRow key={college.id}>
                        <TableCell className="font-medium">
                          <Link
                            to={`/platform/colleges/${college.slug}`}
                            className="text-blue-600 dark:text-blue-400 hover:underline font-semibold"
                          >
                            {college.name}
                          </Link>
                          <div className="text-xs text-muted-foreground">{college.slug}</div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <Badge variant={college.isActive ? "default" : "destructive"}>
                              {college.isActive ? "Active" : "Off"}
                            </Badge>
                            <Badge variant="secondary" className="w-fit">
                              {college.subscriptionStatus}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell className="text-center">{college.students}</TableCell>
                        <TableCell className="text-center">{college.faculty}</TableCell>
                        <TableCell>
                          {college.feeStructureMaintained ? (
                            <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Maintained
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-orange-600 dark:text-orange-400">
                              <AlertTriangle className="h-3.5 w-3.5" /> Missing
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {college.pendingPayment > 0 ? (
                            <span className="text-orange-600 font-semibold">
                              ₹{Number(college.pendingPayment).toLocaleString("en-IN")}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">₹0</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 border-blue-500/10">
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <CardDescription>Latest platform-wide events</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentActivity.length === 0 ? (
              <p className="text-sm text-muted-foreground">No recent activity.</p>
            ) : (
              recentActivity.map((log) => (
                <div key={log.id} className="border-b pb-3 last:border-0">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline" className="text-[10px] border-blue-500/30 text-blue-600 dark:text-blue-400">
                      {log.action}
                    </Badge>
                    <span className="text-[11px] text-muted-foreground">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium">{log.user?.name || "System"}</p>
                  <p className="text-xs text-muted-foreground">
                    {log.organization?.name || "Platform"}
                    {log.details ? ` · ${log.details}` : ""}
                  </p>
                </div>
              ))
            )}
            <Button asChild variant="link" className="px-0 text-blue-600 dark:text-blue-400">
              <Link to="/platform/activity-logs">View all activity</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function MiniStat({
  title,
  value,
  icon: Icon,
}: {
  title: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <Card className="border-blue-500/10">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-blue-500" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground">Across all colleges</p>
      </CardContent>
    </Card>
  );
}
