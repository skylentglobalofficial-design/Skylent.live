import { Button } from "@/components/ui/button";
import type { Class, pagination, user, UserRole } from "@/types";
import CustomAlert from "@/components/global/CustomAlert";
import Search from "@/components/global/Search";

import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { toast } from "sonner";
import { Plus, Upload } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import UserTable from "@/components/users/UserTable";
import UserDialog from "@/components/users/UserDialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";

function getId(item?: { id?: string; _id?: string } | null) {
  return item?._id || item?.id || "";
}

interface Props {
  role: UserRole;
  title: string;
  description: string;
}
export default function UserManagementPage({
  role,
  title,
  description,
}: Props) {
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === "admin";
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState<user[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const batchFilter = searchParams.get("batchId") || "";
  const unassignedFilter = searchParams.get("unassigned") === "true";

  // Form States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<user | null>(null);

  // Delete States
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [createdLogin, setCreatedLogin] = useState<{
    name: string;
    email: string;
    password: string;
  } | null>(null);
  const [importing, setImporting] = useState(false);
  const csvInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 500);

    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    if (role !== "student") return;
    (async () => {
      try {
        const { data } = await api.get("/classes");
        setClasses(data.classes || data || []);
      } catch {
        /* ignore */
      }
    })();
  }, [role]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("limit", "10");
      params.set("role", role);
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (role === "student") {
        if (unassignedFilter) params.set("unassigned", "true");
        else if (batchFilter) params.set("batchId", batchFilter);
      }

      const { data } = (await api.get(`/users?${params.toString()}`)) as {
        data: { users: user[]; pagination: pagination };
      };
      if (data.users) {
        setUsers(data.users);
        setTotalPages(data.pagination.pages);
      } else {
        setUsers([]);
      }
    } catch (error) {
      console.log(error);
      toast.error(`Failed to load ${role}s`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [role, page, debouncedSearch, batchFilter, unassignedFilter]);

  const handleCreate = () => {
    setEditingUser(null);
    setIsFormOpen(true);
  };

  const parseStudentCsv = (text: string) => {
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (lines.length === 0) return [];
    const header = lines[0].toLowerCase();
    const hasHeader =
      header.includes("name") && (header.includes("email") || header.includes("mail"));
    const rows = hasHeader ? lines.slice(1) : lines;
    return rows
      .map((line) => {
        const parts = line.split(",").map((part) => part.trim().replace(/^"|"$/g, ""));
        const [name, email, enrollmentNo] = parts;
        return {
          name,
          email,
          enrollmentNo: enrollmentNo || undefined,
        };
      })
      .filter((row) => row.name && row.email);
  };

  const importStudentsCsv = async (file: File) => {
    try {
      setImporting(true);
      const text = await file.text();
      const rows = parseStudentCsv(text);
      if (rows.length === 0) {
        toast.error("No students found. Use columns: name, email, roll number");
        return;
      }
      const defaultPassword = `Skylent${Math.random().toString(36).slice(2, 8)}!`;
      const { data } = await api.post("/users/bulk", {
        defaultPassword,
        users: rows.map((row) => ({
          name: row.name,
          email: row.email,
          enrollmentNo: row.enrollmentNo,
          role: "STUDENT",
          batchId: defaultBatchId,
        })),
      });
      const count = data?.count ?? rows.length;
      toast.success(`${count} students added`);
      setCreatedLogin({
        name: `${count} students`,
        email: "Each student uses their own email",
        password: defaultPassword,
      });
      fetchUsers();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Could not import the CSV");
    } finally {
      setImporting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/users/delete/${deleteId}`);
      toast.success("User deleted");
      fetchUsers();
    } catch (error) {
      toast.error("Failed to delete user");
      console.log(error);
    } finally {
      setIsDeleteOpen(false);
      setDeleteId(null);
    }
  };

  const setClassFilter = (value: string) => {
    const next = new URLSearchParams(searchParams);
    next.delete("batchId");
    next.delete("unassigned");
    if (value === "unassigned") next.set("unassigned", "true");
    else if (value && value !== "all") next.set("batchId", value);
    setSearchParams(next);
    setPage(1);
  };

  const filterValue = unassignedFilter
    ? "unassigned"
    : batchFilter || "all";

  const defaultBatchId =
    batchFilter && !unassignedFilter ? batchFilter : undefined;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight capitalize">
            {title}
          </h1>
          <p className="text-muted-foreground">{description}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Search search={search} setSearch={setSearch} title={`${role}s`} />
          {isAdmin && role === "student" && (
            <>
              <input
                ref={csvInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void importStudentsCsv(file);
                }}
              />
              <Button
                variant="outline"
                disabled={importing}
                onClick={() => csvInputRef.current?.click()}
              >
                <Upload className="mr-2 h-4 w-4" />
                {importing ? "Importing…" : "Import CSV"}
              </Button>
            </>
          )}
          {isAdmin && (
            <Button onClick={handleCreate}>
              <Plus className="mr-2 h-4 w-4" /> Invite{" "}
              {role.charAt(0).toUpperCase() + role.slice(1)}
            </Button>
          )}
        </div>
      </div>

      {role === "student" && (
        <Card className="border-dashed">
          <CardContent className="pt-4 flex flex-col md:flex-row md:items-center gap-4 justify-between">
            <p className="text-sm text-muted-foreground max-w-xl">
              Students belong to a <strong className="text-foreground">class</strong> first.
              Import a CSV with columns name, email, roll number. Or use{" "}
              <Link to="/classes" className="text-primary underline">
                Classes
              </Link>
              .
            </p>
            <div className="w-full md:w-64 space-y-1">
              <Select value={filterValue} onValueChange={setClassFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by class" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All classes</SelectItem>
                  <SelectItem value="unassigned">Unassigned only</SelectItem>
                  {classes.map((c) => (
                    <SelectItem key={getId(c)} value={getId(c)}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      )}

      <UserTable
        role={role}
        loading={loading}
        setDeleteId={setDeleteId}
        setIsDeleteOpen={setIsDeleteOpen}
        setEditingUser={setEditingUser}
        setIsFormOpen={setIsFormOpen}
        canManage={isAdmin}
        pageNum={page}
        setPageNum={setPage}
        users={users}
        totalPages={totalPages}
      />

      {isAdmin && (
        <UserDialog
          open={isFormOpen}
          setOpen={setIsFormOpen}
          editingUser={editingUser}
          role={role}
          defaultBatchId={defaultBatchId}
          onSuccess={(created) => {
            fetchUsers();
            if (created?.email && created.password) setCreatedLogin(created);
          }}
        />
      )}

      <Dialog open={Boolean(createdLogin)} onOpenChange={(open) => !open && setCreatedLogin(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share this login</DialogTitle>
            <DialogDescription>
              Copy the password now. We will not show it again.
            </DialogDescription>
          </DialogHeader>
          {createdLogin && (
            <div className="space-y-2 rounded-lg border bg-muted/40 p-4 text-sm">
              <p>
                <span className="text-muted-foreground">Name: </span>
                {createdLogin.name}
              </p>
              <p>
                <span className="text-muted-foreground">Email: </span>
                {createdLogin.email}
              </p>
              <p>
                <span className="text-muted-foreground">Password: </span>
                <span className="font-mono">{createdLogin.password}</span>
              </p>
            </div>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (!createdLogin) return;
                void navigator.clipboard.writeText(
                  `${createdLogin.email}\n${createdLogin.password}`
                );
                toast.success("Copied");
              }}
            >
              Copy
            </Button>
            <Button type="button" onClick={() => setCreatedLogin(null)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CustomAlert
        handleDelete={handleDelete}
        isOpen={isDeleteOpen}
        setIsOpen={setIsDeleteOpen}
        title={`Delete ${role}`}
        description="Are you sure? This cannot be undone."
      />
    </div>
  );
}
