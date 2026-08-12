import { useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,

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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Plus, RefreshCw, Trash2, Video } from "lucide-react";
import CustomAlert from "@/components/global/CustomAlert";
import {
  DateTimePicker,
  parseDateTimeValue,
  toDateTimeValue,
} from "@/components/ui/date-time-picker";

type WebinarRow = {
  id: string;
  slug: string;
  title: string;
  startsAt: string;
  status: string;
  priceInr: number;
  zoomJoinUrl: string | null;
  zoomMeetingId: string | null;
  zoomPasscode: string | null;
  minAttendanceMinutes: number;
  durationMinutes: number;
  _count?: { registrations: number };
};

type RegistrationRow = {
  id: string;
  registrationCode: string;
  fullName: string;
  email: string;
  mobile: string;
  status: string;
  paidAt: string | null;
  amountInr: number;
  attendance: {
    durationSeconds: number;
    qualifies: boolean;
    source: string;
  } | null;
};

const emptyForm = {
  title: "",
  slug: "",
  startsAt: "",
  durationMinutes: "90",
  priceInr: "99",
  status: "DRAFT",
  zoomJoinUrl: "",
  zoomMeetingId: "",
  zoomPasscode: "",
  minAttendanceMinutes: "30",
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

function statusVariant(status: string): "default" | "secondary" | "outline" | "destructive" {
  if (status === "PUBLISHED" || status === "PAID" || status === "CREDITS_UNLOCKED") {
    return "default";
  }
  if (status === "LIVE" || status === "ATTENDED") return "secondary";
  if (status === "CANCELLED" || status === "EXPIRED") return "destructive";
  return "outline";
}

export default function PlatformWebinars() {
  const queryClient = useQueryClient();
  const [webinars, setWebinars] = useState<WebinarRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<WebinarRow | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const [detailOpen, setDetailOpen] = useState(false);
  const [selected, setSelected] = useState<WebinarRow | null>(null);
  const [registrations, setRegistrations] = useState<RegistrationRow[]>([]);
  const [regsLoading, setRegsLoading] = useState(false);
  const [attendanceMinutes, setAttendanceMinutes] = useState<Record<string, string>>({});
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<WebinarRow | null>(null);

  const loadWebinars = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/admin/webinars");
      setWebinars(Array.isArray(data) ? data : data?.data || data || []);
    } catch {
      toast.error("Failed to load webinars");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWebinars();
  }, [loadWebinars]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(true);
  };

  const openEdit = (w: WebinarRow) => {
    setEditing(w);
    setForm({
      title: w.title,
      slug: w.slug,
      startsAt: w.startsAt
        ? toDateTimeValue(new Date(w.startsAt))
        : "",
      durationMinutes: String(w.durationMinutes ?? 90),
      priceInr: String(w.priceInr ?? 99),
      status: w.status,
      zoomJoinUrl: w.zoomJoinUrl || "",
      zoomMeetingId: w.zoomMeetingId || "",
      zoomPasscode: w.zoomPasscode || "",
      minAttendanceMinutes: String(w.minAttendanceMinutes ?? 30),
    });
    setFormOpen(true);
  };

  const saveWebinar = async () => {
    if (!form.title.trim() || !form.slug.trim() || !form.startsAt) {
      toast.error("Title, slug and start time are required");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        slug: form.slug.trim(),
        startsAt: (parseDateTimeValue(form.startsAt) || new Date(form.startsAt)).toISOString(),
        durationMinutes: Number(form.durationMinutes) || 90,
        priceInr: Number(form.priceInr),
        status: form.status,
        zoomJoinUrl: form.zoomJoinUrl.trim() || null,
        zoomMeetingId: form.zoomMeetingId.trim() || null,
        zoomPasscode: form.zoomPasscode.trim() || null,
        minAttendanceMinutes: Number(form.minAttendanceMinutes) || 30,
      };
      if (editing) {
        await api.patch(`/admin/webinars/${editing.id}`, payload);
        toast.success("Webinar updated");
      } else {
        await api.post("/admin/webinars", payload);
        toast.success("Webinar created");
      }
      setFormOpen(false);
      await Promise.all([
        loadWebinars(),
        queryClient.invalidateQueries({ queryKey: ["public-webinars"] }),
      ]);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const webinar = pendingDelete;
    setPendingDelete(null);
    try {
      await api.delete(`/admin/webinars/${webinar.id}`);
      toast.success("Webinar deleted");
      if (selected?.id === webinar.id) {
        setDetailOpen(false);
        setSelected(null);
      }
      await Promise.all([
        loadWebinars(),
        queryClient.invalidateQueries({ queryKey: ["public-webinars"] }),
      ]);
    } catch (error: unknown) {
      const message =
        error && typeof error === "object" && "response" in error
          ? (error as { response?: { data?: { message?: string } } }).response
              ?.data?.message
          : undefined;
      toast.error(message || "Could not delete webinar");
    }
  };

  const openDetail = async (w: WebinarRow) => {
    setSelected(w);
    setDetailOpen(true);
    setRegsLoading(true);
    try {
      const { data } = await api.get(`/admin/webinars/${w.id}/registrations`);
      const list = Array.isArray(data) ? data : data?.data || data || [];
      setRegistrations(list);
      const mins: Record<string, string> = {};
      for (const r of list) {
        mins[r.id] = String(
          r.attendance
            ? Math.round(r.attendance.durationSeconds / 60)
            : w.minAttendanceMinutes || 30
        );
      }
      setAttendanceMinutes(mins);
    } catch {
      toast.error("Failed to load registrations");
    } finally {
      setRegsLoading(false);
    }
  };

  const markAttended = async (registrationId: string, force = false) => {
    setMarkingId(registrationId);
    try {
      const minutes = Number(attendanceMinutes[registrationId] || 0);
      const { data } = await api.post(
        `/admin/webinars/registrations/${registrationId}/attendance`,
        {
          durationSeconds: Math.max(0, Math.round(minutes * 60)),
          source: "MANUAL",
          force,
        }
      );
      toast.success(data?.message || data?.data?.message || "Attendance saved");
      if (selected) await openDetail(selected);
      await loadWebinars();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Could not mark attendance");
    } finally {
      setMarkingId(null);
    }
  };

  return (
    <div className="space-y-6 p-6 md:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Webinars</h1>
          <p className="text-muted-foreground">
            Manage webinar events, Zoom links, registrations, and attendance unlocks.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={loadWebinars} disabled={loading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" />
            New webinar
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Video className="h-5 w-5" /> All webinars
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 text-muted-foreground py-8 justify-center">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : webinars.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              No webinars yet. Create one and set the Zoom join URL.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>When</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Zoom</TableHead>
                  <TableHead>Regs</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {webinars.map((w) => (
                  <TableRow key={w.id}>
                    <TableCell>
                      <div className="font-medium">{w.title}</div>
                      <div className="text-xs text-muted-foreground">/{w.slug}</div>
                    </TableCell>
                    <TableCell className="text-sm whitespace-nowrap">
                      {new Date(w.startsAt).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(w.status)}>{w.status}</Badge>
                    </TableCell>
                    <TableCell className="text-xs">
                      {w.zoomJoinUrl ? (
                        <a
                          href={w.zoomJoinUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary underline-offset-2 hover:underline"
                        >
                          Link set
                        </a>
                      ) : (
                        <span className="text-muted-foreground">Missing</span>
                      )}
                    </TableCell>
                    <TableCell>{w._count?.registrations ?? 0}</TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button size="sm" variant="outline" onClick={() => openDetail(w)}>
                        Registrations
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => openEdit(w)}>
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setPendingDelete(w)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create / Edit dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90vh] max-w-xl gap-0 overflow-y-auto p-0">
          <DialogHeader className="border-b border-border px-6 pb-5 pt-6 pr-14">
            <DialogTitle>{editing ? "Edit webinar" : "Create webinar"}</DialogTitle>
            <DialogDescription>
              Configure the session schedule, pricing, and meeting access.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-5 px-6 py-6">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input
                className="h-11"
                value={form.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setForm((f) => ({
                    ...f,
                    title,
                    slug: editing ? f.slug : slugify(title),
                  }));
                }}
              />
            </div>
            <div className="space-y-2">
              <Label>Slug (public URL path)</Label>
              <Input
                className="h-11"
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value) }))}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
              <div className="space-y-2">
                <Label>Starts at</Label>
                <DateTimePicker
                  value={form.startsAt}
                  onChange={(startsAt) => setForm((f) => ({ ...f, startsAt }))}
                  placeholder="Pick start date & time"
                />
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={form.status}
                  onValueChange={(v) => setForm((f) => ({ ...f, status: v }))}
                >
                  <SelectTrigger className="h-11 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["DRAFT", "PUBLISHED", "LIVE", "COMPLETED", "CANCELLED"].map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>Duration (min)</Label>
                <Input
                  className="h-11"
                  type="number"
                  min="15"
                  value={form.durationMinutes}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, durationMinutes: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Price ₹</Label>
                <Input
                  className="h-11"
                  type="number"
                  min="0"
                  value={form.priceInr}
                  onChange={(e) => setForm((f) => ({ ...f, priceInr: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Min attend (min)</Label>
                <Input
                  className="h-11"
                  type="number"
                  min="1"
                  value={form.minAttendanceMinutes}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, minAttendanceMinutes: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="space-y-2 border-t border-border pt-5">
              <Label>Zoom join URL</Label>
              <Input
                className="h-11"
                placeholder="https://zoom.us/j/..."
                value={form.zoomJoinUrl}
                onChange={(e) => setForm((f) => ({ ...f, zoomJoinUrl: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Zoom Meeting ID</Label>
                <Input
                  className="h-11"
                  value={form.zoomMeetingId}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, zoomMeetingId: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Zoom passcode</Label>
                <Input
                  className="h-11"
                  value={form.zoomPasscode}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, zoomPasscode: e.target.value }))
                  }
                />
              </div>
            </div>
          </div>
          <DialogFooter className="border-t border-border bg-muted/20 px-6 py-5">
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button className="min-w-24" onClick={saveWebinar} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Registrations / attendance */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selected?.title}</DialogTitle>
            <DialogDescription>
              Mark attendance with Zoom duration (minutes). Credits unlock when duration ≥
              min attendance ({selected?.minAttendanceMinutes ?? 30} min), or use Force
              unlock.
            </DialogDescription>
          </DialogHeader>
          {regsLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : registrations.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              No registrations yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Attendee</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Duration (min)</TableHead>
                  <TableHead className="text-right">Attendance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {registrations.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      <div className="font-medium">{r.fullName}</div>
                      <div className="text-xs text-muted-foreground">
                        {r.email} · {r.mobile}
                      </div>
                      <div className="text-xs font-mono text-muted-foreground">
                        {r.registrationCode}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(r.status)}>{r.status}</Badge>
                      {r.attendance?.qualifies && (
                        <div className="text-[11px] text-emerald-600 mt-1">Qualified</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Input
                        className="w-20"
                        value={attendanceMinutes[r.id] ?? "30"}
                        onChange={(e) =>
                          setAttendanceMinutes((m) => ({
                            ...m,
                            [r.id]: e.target.value,
                          }))
                        }
                        disabled={
                          !["PAID", "ATTENDED", "CREDITS_UNLOCKED"].includes(r.status)
                        }
                      />
                    </TableCell>
                    <TableCell className="text-right space-x-1">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={
                          markingId === r.id ||
                          !["PAID", "ATTENDED", "CREDITS_UNLOCKED"].includes(r.status)
                        }
                        onClick={() => markAttended(r.id, false)}
                      >
                        {markingId === r.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          "Mark"
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={
                          markingId === r.id ||
                          !["PAID", "ATTENDED", "CREDITS_UNLOCKED"].includes(r.status)
                        }
                        onClick={() => markAttended(r.id, true)}
                      >
                        Force unlock
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
      </Dialog>

      <CustomAlert
        isOpen={!!pendingDelete}
        setIsOpen={(open) => {
          if (!open) setPendingDelete(null);
        }}
        handleDelete={() => void confirmDelete()}
        title={
          pendingDelete
            ? `Delete “${pendingDelete.title}”?`
            : "Delete webinar?"
        }
        description="This removes the webinar from the public page. Registrations for this session will be deleted too."
        confirmLabel="Yes, delete"
      />
    </div>
  );
}
