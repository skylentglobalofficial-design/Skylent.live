import { Button } from "@/components/ui/button";
import type { Class, pagination, user, UserRole } from "@/types";
import CustomAlert from "@/components/global/CustomAlert";
import Search from "@/components/global/Search";

import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { toast } from "sonner";
import { Plus } from "lucide-react";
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
          {isAdmin && (
            <Button onClick={handleCreate}>
              <Plus className="mr-2 h-4 w-4" /> Add{" "}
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
              Prefer roster flow:{" "}
              <Link to="/classes" className="text-primary underline">
                Classes → Manage students
              </Link>
              . Unassigned students will not auto-enroll into course offerings.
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
          onSuccess={fetchUsers}
        />
      )}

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
