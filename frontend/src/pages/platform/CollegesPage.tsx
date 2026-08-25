import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api } from "@/lib/api";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Building2, Edit2, Plus, Trash2 } from "lucide-react";

type Organization = {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  subscriptionStatus: string;
  createdAt: string;
};

export default function CollegesPage() {
  const [colleges, setColleges] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editingCollege, setEditingCollege] = useState<Organization | null>(null);
  const [collegeToDelete, setCollegeToDelete] = useState<Organization | null>(null);

  // Form states
  const [formData, setFormData] = useState({ name: "", slug: "", email: "", phone: "" });
  const [statusData, setStatusData] = useState({ isActive: true, subscriptionStatus: "TRIAL" });
  const [submitting, setSubmitting] = useState(false);

  const fetchColleges = async () => {
    try {
      setLoading(true);
      const res = await api.get("/organizations");
      setColleges(Array.isArray(res.data) ? res.data : (res.data?.data || []));
    } catch (error) {
      toast.error("Failed to load colleges");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchColleges();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await api.post("/organizations", formData);
      toast.success("College created successfully");
      setCreateOpen(false);
      setFormData({ name: "", slug: "", email: "", phone: "" });
      fetchColleges();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create college");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCollege) return;
    try {
      setSubmitting(true);
      await api.put(`/organizations/${editingCollege.id}/status`, statusData);
      toast.success("College status updated");
      setEditOpen(false);
      fetchColleges();
    } catch (error: any) {
      toast.error("Failed to update status");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!collegeToDelete) return;
    try {
      setSubmitting(true);
      await api.delete(`/organizations/${collegeToDelete.id}`);
      toast.success("College deleted successfully");
      setDeleteOpen(false);
      fetchColleges();
    } catch (error: any) {
      toast.error("Failed to delete college");
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (college: Organization) => {
    setEditingCollege(college);
    setStatusData({
      isActive: college.isActive,
      subscriptionStatus: college.subscriptionStatus,
    });
    setEditOpen(true);
  };

  const confirmDelete = (college: Organization) => {
    setCollegeToDelete(college);
    setDeleteOpen(true);
  };

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Manage Colleges</h2>
          <p className="text-muted-foreground mt-1">
            Create and manage organizations on the platform.
          </p>
        </div>
        
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> Add College
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New College</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label>College Name</Label>
                <Input required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="e.g. Apex Engineering College" />
              </div>
              <div className="space-y-2">
                <Label>Slug (URL identifier)</Label>
                <Input
                  required
                  value={formData.slug}
                  onChange={(e) =>
                    setFormData({ ...formData, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })
                  }
                  placeholder="e.g. apex"
                />
              </div>
              <div className="space-y-2">
                <Label>Contact Email</Label>
                <Input type="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} placeholder="admin@apex.edu" />
              </div>
              <div className="space-y-2">
                <Label>Contact Phone</Label>
                <Input value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={submitting}>Create College</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-md border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Organization</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Subscription</TableHead>
              <TableHead>Access</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={5} className="text-center py-6 text-muted-foreground">Loading...</TableCell></TableRow>
            ) : colleges.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center py-6 text-muted-foreground">No colleges found.</TableCell></TableRow>
            ) : (
              colleges.map(college => (
                <TableRow key={college.id}>
                  <TableCell className="font-medium">
                    <Link to={`/platform/colleges/${college.slug}`} className="flex items-center gap-2 hover:underline text-primary">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                      {college.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{college.slug}</TableCell>
                  <TableCell>
                    <Badge variant={college.subscriptionStatus === "ACTIVE" ? "default" : "secondary"}>
                      {college.subscriptionStatus}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={college.isActive ? "default" : "destructive"}>
                      {college.isActive ? "Active" : "Suspended"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" onClick={() => openEditModal(college)} className="mr-2">
                      <Edit2 className="h-4 w-4 mr-1" /> Edit Status
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => confirmDelete(college)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Manage College Status</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateStatus} className="space-y-6">
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <Label className="text-base">Platform Access</Label>
                <p className="text-sm text-muted-foreground">
                  Allow this college to access the platform.
                </p>
              </div>
              <Switch checked={statusData.isActive} onCheckedChange={c => setStatusData({ ...statusData, isActive: c })} />
            </div>
            <div className="space-y-2">
              <Label>Subscription Status</Label>
              <Select value={statusData.subscriptionStatus} onValueChange={v => setStatusData({ ...statusData, subscriptionStatus: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="TRIAL">Trial</SelectItem>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="EXPIRED">Expired</SelectItem>
                  <SelectItem value="CANCELLED">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={submitting}>Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the college "{collegeToDelete?.name}" and all of its associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={submitting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={submitting}
              onClick={handleDelete}
            >
              {submitting ? "Deleting..." : "Delete College"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
