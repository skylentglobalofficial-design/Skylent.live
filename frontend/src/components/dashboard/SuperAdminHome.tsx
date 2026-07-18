import { Link } from "react-router";
import { Building, IndianRupee, Activity, Users, GraduationCap, UsersRound, BookOpen } from "lucide-react";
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

export type SuperAdminDashboardData = {
  stats: {
    totalColleges: number;
    activeColleges: number;
    totalPendingRevenue: number;
    totalStudents: number;
    totalFaculty: number;
    totalAdmins: number;
    totalCourses: number;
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
  }>;
};

export function SuperAdminHome({ data }: { data?: SuperAdminDashboardData }) {
  if (!data || !data.stats) {
    return null;
  }

  const { stats, colleges } = data;

  return (
    <div className="flex-1 space-y-6 p-8 pt-6 bg-background min-h-screen">
      <div className="flex flex-col md:flex-row md:items-center justify-between space-y-4 md:space-y-0 p-6 bg-card rounded-2xl border shadow-sm">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">
            Platform Overview
          </h2>
          <p className="text-primary/80 font-medium mt-1">
            Welcome, Platform Admin! Here is the cross-tenant analytics dashboard.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Colleges Listed
            </CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalColleges}</div>
            <p className="text-xs text-muted-foreground">
              Total organizations on the platform
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Active Colleges
            </CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeColleges}</div>
            <p className="text-xs text-muted-foreground">
              Colleges currently using the LMS
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Pending Revenue (Unpaid)
            </CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ₹{stats.totalPendingRevenue.toLocaleString("en-IN")}
            </div>
            <p className="text-xs text-muted-foreground">
              Sum of all pending invoices across colleges
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-4 mt-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Students
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalStudents}</div>
            <p className="text-xs text-muted-foreground">Across all colleges</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Faculty
            </CardTitle>
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalFaculty}</div>
            <p className="text-xs text-muted-foreground">Across all colleges</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Org Admins
            </CardTitle>
            <UsersRound className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalAdmins}</div>
            <p className="text-xs text-muted-foreground">College administrators</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Courses
            </CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalCourses}</div>
            <p className="text-xs text-muted-foreground">Active course offerings</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 mt-6">
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Listed Colleges & Organizations</CardTitle>
            <CardDescription>
              A complete list of all organizations operating on the Skylent platform.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border bg-background overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>College Name</TableHead>
                    <TableHead>Slug</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-center">Students</TableHead>
                    <TableHead className="text-center">Faculty</TableHead>
                    <TableHead className="text-right">Pending Payments</TableHead>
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
                          <Link to={`/platform/colleges/${college.slug}`} className="text-primary hover:underline font-semibold">
                            {college.name}
                          </Link>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {college.slug}
                        </TableCell>
                        <TableCell>
                          <Badge variant={college.subscriptionStatus === "ACTIVE" ? "default" : "secondary"}>
                            {college.subscriptionStatus}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">{college.students}</TableCell>
                        <TableCell className="text-center">{college.faculty}</TableCell>
                        <TableCell className="text-right font-medium text-foreground">
                          {college.pendingPayment > 0 ? (
                            <span className="text-orange-600 dark:text-orange-400 font-semibold">
                              ₹{college.pendingPayment.toLocaleString("en-IN")}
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
      </div>
    </div>
  );
}
