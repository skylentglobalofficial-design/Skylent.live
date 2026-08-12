import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Plus, UserMinus, UserPlus } from "lucide-react";

import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import type { Class, user } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import CustomAlert from "@/components/global/CustomAlert";

function getId(item?: { id?: string; _id?: string } | null) {
  return item?._id || item?.id || "";
}

type RosterStudent = {
  id?: string;
  _id?: string;
  name: string;
  email: string;
  enrollmentNo?: string | null;
  phone?: string | null;
};

export default function ClassDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [batch, setBatch] = useState<Class | null>(null);
  const [students, setStudents] = useState<RosterStudent[]>([]);
  const [loading, setLoading] = useState(true);

  const [addOpen, setAddOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [available, setAvailable] = useState<user[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loadingAvailable, setLoadingAvailable] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null);

  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("Test@12345");
  const [newEnrollment, setNewEnrollment] = useState("");

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const [batchRes, studentsRes] = await Promise.all([
        api.get(`/classes/${id}`),
        api.get(`/classes/${id}/students`),
      ]);
      setBatch(batchRes.data);
      setStudents(Array.isArray(studentsRes.data) ? studentsRes.data : []);
    } catch (error: any) {
      console.error(error);
      toast.error(error.response?.data?.message || "Failed to load class");
      navigate("/classes");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    load();
  }, [load]);

  const openAddExisting = async () => {
    setAddOpen(true);
    setSelectedIds([]);
    try {
      setLoadingAvailable(true);
      // Unassigned first; also allow picking anyone not already in this class
      const { data } = await api.get(
        `/users?role=student&unassigned=true&limit=100`
      );
      const list: user[] = data.users || data || [];
      // Also fetch a wider student list and filter out current class
      const allRes = await api.get(`/users?role=student&limit=100`);
      const all: user[] = allRes.data.users || allRes.data || [];
      const rosterIds = new Set(students.map((s) => getId(s)));
      const merged = new Map<string, user>();
      for (const u of [...list, ...all]) {
        const uid = getId(u);
        if (!uid || rosterIds.has(uid)) continue;
        merged.set(uid, u);
      }
      setAvailable(Array.from(merged.values()));
    } catch (error) {
      toast.error("Failed to load students");
    } finally {
      setLoadingAvailable(false);
    }
  };

  const toggleSelect = (userId: string) => {
    setSelectedIds((prev) =>
      prev.includes(userId) ? prev.filter((x) => x !== userId) : [...prev, userId]
    );
  };

  const assignSelected = async () => {
    if (!id || selectedIds.length === 0) {
      toast.error("Select at least one student");
      return;
    }
    try {
      setSaving(true);
      const { data } = await api.post(`/classes/${id}/students`, {
        userIds: selectedIds,
      });
      if (data?.capacityWarning) {
        toast.warning(data.capacityWarning);
      }
      toast.success(`Added ${selectedIds.length} student(s) to class`);
      setAddOpen(false);
      load();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to assign students");
    } finally {
      setSaving(false);
    }
  };

  const createStudent = async () => {
    if (!id || !newName.trim() || !newEmail.trim() || !newPassword) {
      toast.error("Name, email, and password are required");
      return;
    }
    try {
      setSaving(true);
      await api.post(`/classes/${id}/students/create`, {
        name: newName.trim(),
        email: newEmail.trim(),
        password: newPassword,
        enrollmentNo: newEnrollment.trim() || undefined,
      });
      toast.success("Student created and added to this class");
      setCreateOpen(false);
      setNewName("");
      setNewEmail("");
      setNewPassword("Test@12345");
      setNewEnrollment("");
      load();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create student");
    } finally {
      setSaving(false);
    }
  };

  const removeStudent = async (userId: string) => {
    if (!id || !userId) return;
    try {
      await api.delete(`/classes/${id}/students/${userId}`);
      toast.success("Student removed from class");
      load();
    } catch (error: unknown) {
      const message =
        error && typeof error === "object" && "response" in error
          ? (error as { response?: { data?: { message?: string } } }).response
              ?.data?.message
          : undefined;
      toast.error(message || "Failed to remove student");
    }
  };

  const capacity = batch?.capacity ?? 0;
  const count = students.length;
  const overCapacity = capacity > 0 && count > capacity;

  const headerMeta = useMemo(() => {
    if (!batch) return "";
    const parts = [
      batch.program?.name,
      batch.academicYear?.name,
      batch.currentSemester?.name,
    ].filter(Boolean);
    return parts.join(" · ");
  }, [batch]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center p-6">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!batch) return null;

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <Button variant="ghost" size="sm" className="-ml-2 mb-1" asChild>
            <Link to="/classes">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to classes
            </Link>
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">{batch.name}</h1>
          <p className="text-muted-foreground">
            {headerMeta || "Class roster"} ·{" "}
            <span className={overCapacity ? "text-amber-600 font-medium" : ""}>
              {count}
              {capacity ? ` / ${capacity}` : ""} students
            </span>
          </p>
        </div>
        {isAdmin && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={openAddExisting}>
              <UserPlus className="mr-2 h-4 w-4" />
              Add existing
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              New student in class
            </Button>
          </div>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Students in this class</CardTitle>
          <CardDescription>
            {isAdmin
              ? "Students belong to a class first. When you create course offerings with auto-enroll, everyone on this roster is enrolled. Students added later need “Enroll batch” on the offering."
              : "Roster is managed by the college admin. Teachers teach courses they are assigned to."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Enrollment no.</TableHead>
                {isAdmin && <TableHead className="text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={isAdmin ? 4 : 3}
                    className="h-28 text-center text-muted-foreground"
                  >
                    {isAdmin
                      ? "No students yet. Add existing accounts or create a new student for this class."
                      : "No students in this class yet."}
                  </TableCell>
                </TableRow>
              ) : (
                students.map((s) => {
                  const sid = getId(s);
                  return (
                    <TableRow key={sid}>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell>{s.email}</TableCell>
                      <TableCell>{s.enrollmentNo || "—"}</TableCell>
                      {isAdmin && (
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-600"
                            onClick={() => setPendingRemoveId(sid)}
                          >
                            <UserMinus className="mr-1 h-4 w-4" />
                            Remove
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add existing dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add students to {batch.name}</DialogTitle>
            <DialogDescription>
              Pick unassigned students or move students from another class into this one.
            </DialogDescription>
          </DialogHeader>
          {loadingAvailable ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : available.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">
              No other students available. Create a new student for this class instead.
            </p>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {available.map((u) => {
                const uid = getId(u);
                return (
                  <label
                    key={uid}
                    className="flex items-center gap-3 rounded-md border p-3 cursor-pointer hover:bg-muted/40"
                  >
                    <Checkbox
                      checked={selectedIds.includes(uid)}
                      onCheckedChange={() => toggleSelect(uid)}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{u.name}</div>
                      <div className="text-xs text-muted-foreground truncate">{u.email}</div>
                    </div>
                    {u.studentClass?.name ? (
                      <Badge variant="outline" className="shrink-0">
                        {u.studentClass.name}
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="shrink-0">
                        Unassigned
                      </Badge>
                    )}
                  </label>
                );
              })}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button onClick={assignSelected} disabled={saving || selectedIds.length === 0}>
              {saving ? "Adding…" : `Add ${selectedIds.length || ""}`.trim()}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create student dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New student in {batch.name}</DialogTitle>
            <DialogDescription>
              Creates a student account already assigned to this class.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="space-y-2">
              <Label>Full name *</Label>
              <Input value={newName} onChange={(e) => setNewName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Email *</Label>
              <Input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Password *</Label>
              <Input
                type="text"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Enrollment no. (optional)</Label>
              <Input
                value={newEnrollment}
                onChange={(e) => setNewEnrollment(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button onClick={createStudent} disabled={saving}>
              {saving ? "Creating…" : "Create student"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CustomAlert
        isOpen={!!pendingRemoveId}
        setIsOpen={(open) => {
          if (!open) setPendingRemoveId(null);
        }}
        handleDelete={() => {
          if (!pendingRemoveId) return;
          const userId = pendingRemoveId;
          setPendingRemoveId(null);
          void removeStudent(userId);
        }}
        title="Remove this student?"
        description="They will be taken off this class roster and become unassigned. You can add them back later."
        confirmLabel="Yes, remove"
      />
    </div>
  );
}
