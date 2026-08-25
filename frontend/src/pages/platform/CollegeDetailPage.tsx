import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useParams, Link, useSearchParams } from "react-router";
import { api } from "@/lib/api";
import {
  ArrowLeft,
  Building2,
  Users,
  GraduationCap,
  IndianRupee,
  BookOpen,
  Shield,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Briefcase,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ORG_FEATURES } from "@/lib/features";

const ASSIGNABLE_ROLES = [
  { value: "ORG_ADMIN", label: "Admin" },
  { value: "FACULTY", label: "Teacher" },
  { value: "STUDENT", label: "Student" },
  { value: "PARENT", label: "Parent" },
  { value: "OPEN_STUDENT", label: "Learner" },
] as const;

type TenantUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
};

type ActivityRow = {
  id: string;
  action: string;
  details?: string | null;
  createdAt: string;
  user?: { name?: string; email?: string; role?: string };
};

type InspectCourse = {
  id: string;
  title: string;
  status: string;
  mode: string;
  batch?: { name?: string } | null;
  subject?: { name?: string; code?: string } | null;
  semester?: { name?: string } | null;
  _count?: { enrollments?: number; contentSections?: number };
  enrollments?: Array<{
    id: string;
    student?: { name?: string; email?: string; enrollmentNo?: string | null };
  }>;
};

type InspectDrive = {
  id: string;
  title: string;
  driveDate: string;
  lastApplyDate: string;
  ctc?: string | null;
  company?: { name?: string } | null;
  jobRoles?: Array<{ title: string; openings: number }>;
  _count?: { applications?: number };
};

export default function CollegeDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") || "overview";

  const [college, setCollege] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<TenantUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [roleSaving, setRoleSaving] = useState<string | null>(null);
  const [billing, setBilling] = useState<any>(null);
  const [billingLoading, setBillingLoading] = useState(false);
  const [activity, setActivity] = useState<ActivityRow[]>([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [featureUser, setFeatureUser] = useState<TenantUser | null>(null);
  const [featureFullAccess, setFeatureFullAccess] = useState(true);
  const [featureKeys, setFeatureKeys] = useState<string[]>([]);
  const [featuresLoading, setFeaturesLoading] = useState(false);
  const [featuresSaving, setFeaturesSaving] = useState(false);
  const [createUserOpen, setCreateUserOpen] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    password: "",
    role: "ORG_ADMIN",
  });
  const [inspectLoading, setInspectLoading] = useState(false);
  const [inspectCourses, setInspectCourses] = useState<InspectCourse[]>([]);
  const [inspectDrives, setInspectDrives] = useState<InspectDrive[]>([]);
  const [openCourseId, setOpenCourseId] = useState<string | null>(null);

  const loadCollege = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get(`/organizations/slug/${slug}`);
      setCollege(res.data);
    } catch (error) {
      console.error("Failed to fetch college", error);
      setCollege(null);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadCollege();
  }, [loadCollege]);

  const loadUsers = useCallback(async () => {
    if (!college?.id) return;
    try {
      setUsersLoading(true);
      const res = await api.get(`/users?organizationId=${college.id}&limit=100`);
      // axios interceptor unwraps { status, data } → data; /users normalizes to { users, pagination }
      const payload = res.data;
      const list =
        payload?.users ||
        payload?.data?.users ||
        (Array.isArray(payload) ? payload : []) ||
        [];
      setUsers(list);
    } catch {
      toast.error("Failed to load tenant users");
      setUsers([]);
    } finally {
      setUsersLoading(false);
    }
  }, [college?.id]);

  const loadBilling = useCallback(async () => {
    if (!college?.id) return;
    try {
      setBillingLoading(true);
      const res = await api.get(`/billing/organizations/${college.id}`);
      setBilling(res.data);
    } catch {
      toast.error("Failed to load billing records");
      setBilling(null);
    } finally {
      setBillingLoading(false);
    }
  }, [college?.id]);

  const loadInspect = useCallback(async () => {
    if (!college?.id) return;
    try {
      setInspectLoading(true);
      const res = await api.get(`/organizations/${college.id}/inspect`);
      setInspectCourses(res.data?.courseOfferings || []);
      setInspectDrives(res.data?.placementDrives || []);
    } catch {
      toast.error("Failed to load courses and campus drives");
      setInspectCourses([]);
      setInspectDrives([]);
    } finally {
      setInspectLoading(false);
    }
  }, [college?.id]);

  const loadActivity = useCallback(async () => {
    if (!college?.id) return;
    try {
      setActivityLoading(true);
      const res = await api.get(`/activity-logs?organizationId=${college.id}&limit=50`);
      const rows = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setActivity(rows);
    } catch {
      // Prefer embedded recentActivity if API fails
      setActivity(college?.recentActivity || []);
    } finally {
      setActivityLoading(false);
    }
  }, [college?.id, college?.recentActivity]);

  useEffect(() => {
    if (!college?.id) return;
    if (tab === "users") loadUsers();
    if (tab === "billing") loadBilling();
    if (tab === "activity") loadActivity();
    if (tab === "courses" || tab === "drives") loadInspect();
  }, [tab, college?.id, loadUsers, loadBilling, loadActivity, loadInspect]);

  const openFeatures = async (person: TenantUser) => {
    setFeatureUser(person);
    setFeaturesLoading(true);
    try {
      const { data } = await api.get(`/users/${person.id}/features`);
      const fullAccess = Boolean(data?.fullAccess);
      setFeatureFullAccess(fullAccess);
      setFeatureKeys(
        fullAccess
          ? ORG_FEATURES.map((feature) => feature.key)
          : Array.isArray(data?.features)
            ? data.features
            : []
      );
    } catch {
      toast.error("Failed to load features");
      setFeatureUser(null);
    } finally {
      setFeaturesLoading(false);
    }
  };

  const saveFeatures = async () => {
    if (!featureUser) return;
    try {
      setFeaturesSaving(true);
      await api.put(`/users/${featureUser.id}/features`, {
        fullAccess: featureFullAccess,
        features: featureFullAccess ? [] : featureKeys,
      });
      toast.success("Features updated");
      setFeatureUser(null);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to save features");
    } finally {
      setFeaturesSaving(false);
    }
  };

  const createTenantUser = async (e: FormEvent) => {
    e.preventDefault();
    if (!college?.id) return;
    try {
      setCreatingUser(true);
      await api.post("/users", {
        name: newUser.name.trim(),
        email: newUser.email.trim(),
        password: newUser.password,
        role: newUser.role,
        organizationId: college.id,
      });
      toast.success("User created in this college");
      setCreateUserOpen(false);
      setNewUser({ name: "", email: "", password: "", role: "ORG_ADMIN" });
      await loadUsers();
      await loadCollege();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to create user");
    } finally {
      setCreatingUser(false);
    }
  };

  const assignRole = async (userId: string, role: string) => {
    try {
      setRoleSaving(userId);
      await api.patch(`/users/${userId}/role`, { role });
      toast.success("Role updated");
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role } : u)));
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to update role");
    } finally {
      setRoleSaving(null);
    }
  };

  if (loading) {
    return (
      <div className="p-8 space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      </div>
    );
  }

  if (!college) {
    return (
      <div className="p-8">
        <div className="text-center py-12 bg-card rounded-xl border shadow-sm">
          <h2 className="text-2xl font-bold mb-4">College Not Found</h2>
          <p className="text-muted-foreground mb-6">
            The requested organization could not be found or you do not have permission to view it.
          </p>
          <Button asChild>
            <Link to="/platform/colleges">Back to Tenants</Link>
          </Button>
        </div>
      </div>
    );
  }

  const stats = college.stats || {};

  return (
    <div className="flex-1 space-y-6 p-6 md:p-8 pt-6 bg-background min-h-screen">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/platform/colleges">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{college.name}</h1>
          <p className="text-muted-foreground flex items-center gap-2 mt-1">
            <Building2 className="h-4 w-4" /> {college.slug}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Badge variant={college.isActive ? "default" : "destructive"} className="px-3 py-1 text-sm">
          {college.isActive ? "Active platform access" : "Suspended"}
        </Badge>
        <Badge
          variant={college.subscriptionStatus === "ACTIVE" ? "default" : "secondary"}
          className="px-3 py-1 text-sm"
        >
          Plan: {college.subscriptionStatus}
        </Badge>
        <Badge
          variant={stats.feeStructureMaintained ? "default" : "destructive"}
          className="px-3 py-1 text-sm"
        >
          {stats.feeStructureMaintained ? "Fee structure OK" : "Fee structure missing"}
        </Badge>
      </div>

      <Tabs
        value={tab}
        onValueChange={(v) => {
          setSearchParams(v === "overview" ? {} : { tab: v });
        }}
      >
        <TabsList className="flex h-auto flex-wrap gap-1">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="users">Users & roles</TabsTrigger>
          <TabsTrigger value="courses">Courses & enrollments</TabsTrigger>
          <TabsTrigger value="drives">Campus drives</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
          <TabsTrigger value="billing">Fees & billing</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6 mt-6">
          <h2 className="text-xl font-semibold">Tenant statistics</h2>
          <div className="grid gap-4 md:grid-cols-4">
            <StatCard title="Students" value={stats.students || 0} icon={Users} />
            <StatCard title="Faculty" value={stats.faculty || 0} icon={GraduationCap} />
            <StatCard title="Admins" value={stats.admins || 0} icon={Shield} />
            <StatCard title="Course offerings" value={stats.courseOfferings || 0} icon={BookOpen} />
          </div>
          <div className="grid gap-4 md:grid-cols-4">
            <StatCard title="Programs" value={stats.programs || 0} />
            <StatCard title="Batches" value={stats.batches || 0} />
            <StatCard
              title="Pending platform fees"
              value={`₹${Number(stats.pendingPayment || 0).toLocaleString("en-IN")}`}
              icon={IndianRupee}
              accent
            />
            <StatCard title="Parents" value={stats.parents || 0} />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Contact</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <Row label="Email" value={college.email || "N/A"} />
                <Row label="Phone" value={college.phone || "N/A"} />
                <Row label="Website" value={college.website || "N/A"} />
                <Row
                  label="Joined"
                  value={new Date(college.createdAt).toLocaleDateString()}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Fee & payment health</CardTitle>
                <CardDescription>Whether this tenant maintains fee structures</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-center gap-2">
                  {stats.feeStructureMaintained ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-orange-500" />
                  )}
                  <span>
                    {stats.feeStructureMaintained
                      ? "Active fee structures are configured"
                      : "No active fee structure found"}
                  </span>
                </div>
                <Row label="Fee structures" value={String(stats.feeStructures ?? 0)} />
                <Row label="Active structures" value={String(stats.activeFeeStructures ?? 0)} />
                <Row label="Student fee records" value={String(stats.studentFees ?? 0)} />
                <Row label="Paid student fees" value={String(stats.paidStudentFees ?? 0)} />
                <Row
                  label="Overdue platform invoices"
                  value={String(stats.overdueInvoiceCount ?? 0)}
                />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="users" className="mt-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold">Users & role assignment</h2>
              <p className="text-sm text-muted-foreground">
                Add a college admin or staff, change roles, then choose which features they can use.
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={loadUsers} disabled={usersLoading}>
                Refresh
              </Button>
              <Button size="sm" onClick={() => setCreateUserOpen(true)}>
                <Plus className="mr-1 h-4 w-4" /> Add user
              </Button>
            </div>
          </div>
          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[200px]">Role</TableHead>
                    <TableHead className="w-[120px]">Features</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {usersLoading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-20 text-center">
                        Loading users...
                      </TableCell>
                    </TableRow>
                  ) : users.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-20 text-center text-muted-foreground">
                        No users in this tenant.
                      </TableCell>
                    </TableRow>
                  ) : (
                    users.map((u) => (
                      <TableRow key={u.id}>
                        <TableCell className="font-medium">{u.name}</TableCell>
                        <TableCell className="text-muted-foreground">{u.email}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{u.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <Select
                            value={u.role}
                            disabled={roleSaving === u.id || u.role === "SUPER_ADMIN"}
                            onValueChange={(role) => assignRole(u.id, role)}
                          >
                            <SelectTrigger className="h-9 min-w-[140px]">
                              <SelectValue
                                placeholder={
                                  ASSIGNABLE_ROLES.find((r) => r.value === u.role)?.label ||
                                  u.role
                                }
                              />
                            </SelectTrigger>
                            <SelectContent>
                              {ASSIGNABLE_ROLES.map((r) => (
                                <SelectItem key={r.value} value={r.value}>
                                  {r.label}
                                </SelectItem>
                              ))}
                              {u.role === "SUPER_ADMIN" && (
                                <SelectItem value="SUPER_ADMIN">Super admin</SelectItem>
                              )}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={u.role === "SUPER_ADMIN"}
                            onClick={() => openFeatures(u)}
                          >
                            Features
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="courses" className="mt-6 space-y-4">
          <div>
            <h2 className="text-xl font-semibold">Courses and who is enrolled</h2>
            <p className="text-sm text-muted-foreground">
              Every course in this college, with the student list for each one.
            </p>
          </div>
          {inspectLoading ? (
            <p className="text-sm text-muted-foreground">Loading courses…</p>
          ) : inspectCourses.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No courses in this college yet.
              </CardContent>
            </Card>
          ) : (
            inspectCourses.map((course) => {
              const open = openCourseId === course.id;
              return (
                <Card key={course.id}>
                  <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <CardTitle className="text-lg">
                          {course.subject?.name || course.title}
                        </CardTitle>
                        <CardDescription>
                          {course.batch?.name || "No class"} · {course.semester?.name || "No term"} ·{" "}
                          {course.mode}
                        </CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{course.status}</Badge>
                        <Badge variant="secondary">
                          {course._count?.enrollments ?? 0} enrolled
                        </Badge>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setOpenCourseId(open ? null : course.id)}
                        >
                          {open ? "Hide students" : "Show students"}
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  {open && (
                    <CardContent>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Roll no</TableHead>
                            <TableHead>Email</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(course.enrollments || []).length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={3} className="text-muted-foreground">
                                No students enrolled in this course.
                              </TableCell>
                            </TableRow>
                          ) : (
                            (course.enrollments || []).map((row) => (
                              <TableRow key={row.id}>
                                <TableCell className="font-medium">
                                  {row.student?.name || "—"}
                                </TableCell>
                                <TableCell>{row.student?.enrollmentNo || "—"}</TableCell>
                                <TableCell className="text-muted-foreground">
                                  {row.student?.email || "—"}
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </CardContent>
                  )}
                </Card>
              );
            })
          )}
        </TabsContent>

        <TabsContent value="drives" className="mt-6 space-y-4">
          <div className="flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-muted-foreground" />
            <h2 className="text-xl font-semibold">Campus drives</h2>
          </div>
          <Card>
            <CardContent className="pt-6">
              {inspectLoading ? (
                <p className="text-sm text-muted-foreground">Loading drives…</p>
              ) : inspectDrives.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No campus drives for this college yet.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Drive</TableHead>
                      <TableHead>Company</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Roles</TableHead>
                      <TableHead>Applications</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {inspectDrives.map((drive) => (
                      <TableRow key={drive.id}>
                        <TableCell className="font-medium">{drive.title}</TableCell>
                        <TableCell>{drive.company?.name || "—"}</TableCell>
                        <TableCell>
                          {drive.driveDate
                            ? new Date(drive.driveDate).toLocaleDateString("en-IN")
                            : "—"}
                        </TableCell>
                        <TableCell>
                          {(drive.jobRoles || []).map((r) => r.title).join(", ") || "—"}
                        </TableCell>
                        <TableCell>{drive._count?.applications ?? 0}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity" className="mt-6 space-y-4">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-muted-foreground" />
            <h2 className="text-xl font-semibold">Tenant activity log</h2>
          </div>
          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Action</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Details</TableHead>
                    <TableHead>Time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activityLoading ? (
                    <TableRow>
                      <TableCell colSpan={4} className="h-20 text-center">
                        Loading...
                      </TableCell>
                    </TableRow>
                  ) : activity.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="h-20 text-center text-muted-foreground">
                        No activity for this tenant.
                      </TableCell>
                    </TableRow>
                  ) : (
                    activity.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell>
                          <Badge variant="secondary">{log.action}</Badge>
                        </TableCell>
                        <TableCell className="text-sm">
                          {log.user?.name || "—"}
                          <div className="text-xs text-muted-foreground">{log.user?.email}</div>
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
        </TabsContent>

        <TabsContent value="billing" className="mt-6 space-y-4">
          <h2 className="text-xl font-semibold">Fees, invoices & payment structure</h2>
          {billingLoading ? (
            <Skeleton className="h-40 w-full" />
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-3">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Subscription</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Badge variant="secondary">{billing?.subscriptionStatus || college.subscriptionStatus}</Badge>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Ends:{" "}
                      {billing?.subscriptionEndsAt
                        ? new Date(billing.subscriptionEndsAt).toLocaleDateString()
                        : "—"}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Student fee structure</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stats.activeFeeStructures ?? 0}</div>
                    <p className="text-xs text-muted-foreground">
                      Active structures · {stats.feeStructures ?? 0} total
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Student fee records</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stats.studentFees ?? 0}</div>
                    <p className="text-xs text-muted-foreground">
                      {stats.paidStudentFees ?? 0} paid
                    </p>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Platform subscriptions</CardTitle>
                  <CardDescription>Plans assigned to this tenant</CardDescription>
                </CardHeader>
                <CardContent>
                  {(billing?.subscriptions || []).length === 0 ? (
                    <p className="text-sm text-muted-foreground">No subscription history.</p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Plan</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Price</TableHead>
                          <TableHead>Starts</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {billing.subscriptions.map((s: any) => (
                          <TableRow key={s.id}>
                            <TableCell className="font-medium">{s.plan?.name || "—"}</TableCell>
                            <TableCell>
                              <Badge variant="outline">{s.status}</Badge>
                            </TableCell>
                            <TableCell>
                              ₹{Number(s.plan?.price || 0).toLocaleString("en-IN")} /{" "}
                              {s.plan?.interval || "—"}
                            </TableCell>
                            <TableCell>
                              {s.startsAt ? new Date(s.startsAt).toLocaleDateString() : "—"}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Invoices & payments</CardTitle>
                  <CardDescription>Platform billing invoices for this tenant</CardDescription>
                </CardHeader>
                <CardContent>
                  {(billing?.invoices || []).length === 0 ? (
                    <p className="text-sm text-muted-foreground">No invoices recorded.</p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Invoice</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Due</TableHead>
                          <TableHead>Payments</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {billing.invoices.map((inv: any) => (
                          <TableRow key={inv.id}>
                            <TableCell className="font-medium">{inv.invoiceNo}</TableCell>
                            <TableCell>
                              <Badge variant="secondary">{inv.status}</Badge>
                            </TableCell>
                            <TableCell>
                              ₹{Number(inv.amount || 0).toLocaleString("en-IN")} {inv.currency}
                            </TableCell>
                            <TableCell>
                              {inv.dueDate ? new Date(inv.dueDate).toLocaleDateString() : "—"}
                            </TableCell>
                            <TableCell>{inv.payments?.length ?? 0}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={createUserOpen} onOpenChange={setCreateUserOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add user to {college.name}</DialogTitle>
            <DialogDescription>
              Creates a tenant-scoped account. Use Admin for a college administrator.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={createTenantUser} className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input
                required
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                required
                type="email"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Password</Label>
              <Input
                required
                type="password"
                minLength={8}
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Role</Label>
              <Select
                value={newUser.role}
                onValueChange={(role) => setNewUser({ ...newUser, role })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ASSIGNABLE_ROLES.map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateUserOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={creatingUser}>
                {creatingUser ? "Creating…" : "Create user"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(featureUser)} onOpenChange={(open) => !open && setFeatureUser(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Features for {featureUser?.name}</DialogTitle>
            <DialogDescription>
              Choose what this person can use in {college.name}. Role stays the same.
            </DialogDescription>
          </DialogHeader>
          {featuresLoading ? (
            <p className="text-sm text-muted-foreground">Loading features…</p>
          ) : (
            <div className="space-y-4">
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={featureFullAccess}
                  onCheckedChange={(checked) => {
                    const next = Boolean(checked);
                    setFeatureFullAccess(next);
                    if (next) {
                      setFeatureKeys(ORG_FEATURES.map((feature) => feature.key));
                    }
                  }}
                />
                Full college access
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                {ORG_FEATURES.map((feature) => (
                  <label key={feature.key} className="flex items-start gap-2 text-sm">
                    <Checkbox
                      checked={featureKeys.includes(feature.key)}
                      disabled={featureFullAccess}
                      onCheckedChange={(checked) => {
                        setFeatureKeys((current) =>
                          checked
                            ? [...current, feature.key]
                            : current.filter((key) => key !== feature.key)
                        );
                      }}
                    />
                    <span>{feature.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setFeatureUser(null)}>
              Cancel
            </Button>
            <Button onClick={saveFeatures} disabled={featuresLoading || featuresSaving}>
              {featuresSaving ? "Saving…" : "Save features"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  accent,
}: {
  title: string;
  value: string | number;
  icon?: React.ComponentType<{ className?: string }>;
  accent?: boolean;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {Icon ? <Icon className="h-4 w-4 text-muted-foreground" /> : null}
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-bold ${accent ? "text-orange-600 dark:text-orange-400" : ""}`}>
          {value}
        </div>
      </CardContent>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b pb-2">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-right max-w-[60%] truncate">{value}</span>
    </div>
  );
}
