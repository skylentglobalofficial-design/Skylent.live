import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";

import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import { Button } from "@/components/ui/button";
import Search from "@/components/global/Search";
import CustomAlert from "@/components/global/CustomAlert";
import type { pagination, subject } from "@/types";
import { SubjectTable } from "@/components/subjects/SubjectTable";
import { SubjectForm } from "@/components/subjects/SubjectForm";

export const Subjects = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [subjects, setSubjects] = useState<subject[]>([]);
  const [loading, setLoading] = useState(true);

  // --- Search & Pagination State ---
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [pageNum, setPageNum] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // --- Dialog States ---
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<subject | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // 1. Handle Debounce
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPageNum(1); // Reset to page 1 on new search
    }, 500);
    return () => clearTimeout(handler);
  }, [search]);

  // 2. Fetch Subjects
  const fetchSubjects = async () => {
    try {
      setLoading(true);

      // Construct Query Params
      const params = new URLSearchParams();
      params.append("page", pageNum.toString());
      params.append("limit", "10");
      if (debouncedSearch) params.append("search", debouncedSearch);

      const { data } = (await api.get(`/subjects?${params.toString()}`)) as {
        data: { subjects: subject[]; pagination: pagination };
      };

      // Handle response structure { subjects: [], pagination: {} }
      if (data.subjects) {
        setSubjects(data.subjects);
        setTotalPages(data.pagination.pages);
      } else {
        setSubjects([]);
      }
    } catch (error) {
      toast.error("Failed to load subjects");
    } finally {
      setLoading(false);
    }
  };

  // Trigger fetch when Page or Search changes
  useEffect(() => {
    fetchSubjects();
  }, [pageNum, debouncedSearch]);

  const handleCreate = () => {
    if (!isAdmin) {
      toast.error("Only college admins can create subjects");
      return;
    }
    setEditingSubject(null);
    setIsFormOpen(true);
  };

  const handleEdit = (item: subject) => {
    if (!isAdmin) {
      toast.error("Only college admins can edit subjects");
      return;
    }
    setEditingSubject(item);
    setIsFormOpen(true);
  };

  const handleDeleteClick = (id: string) => {
    if (!isAdmin) {
      toast.error("Only college admins can delete subjects");
      return;
    }
    setDeleteId(id);
    setIsDeleteOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteId || !isAdmin) return;
    try {
      await api.delete(`/subjects/delete/${deleteId}`);
      toast.success("Subject deleted successfully");
      fetchSubjects();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to delete subject");
    } finally {
      setIsDeleteOpen(false);
      setDeleteId(null);
    }
  };
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Subjects</h1>
          <p className="text-muted-foreground">
            Manage curriculum subjects and codes.
            {!isAdmin && " (View only — college admin manages the catalog.)"}
          </p>
        </div>
        <div className="flex gap-3">
          <Search search={search} setSearch={setSearch} title="Subject" />
          {isAdmin && (
            <Button onClick={handleCreate}>
              <Plus className="mr-2 h-4 w-4" /> Create Subject
            </Button>
          )}
        </div>
      </div>
      {/* table */}
      <SubjectTable
        data={subjects}
        loading={loading}
        onEdit={handleEdit}
        onDelete={handleDeleteClick}
        canManage={isAdmin}
        page={pageNum}
        setPage={setPageNum}
        totalPages={totalPages}
      />
      {/* form */}
      {isAdmin && (
        <SubjectForm
          open={isFormOpen}
          onOpenChange={setIsFormOpen}
          initialData={editingSubject}
          onSuccess={fetchSubjects}
        />
      )}
      {isAdmin && (
        <CustomAlert
          handleDelete={confirmDelete}
          isOpen={isDeleteOpen}
          setIsOpen={setIsDeleteOpen}
          title="Delete Subject"
          description="Are you sure you want to delete this subject? This action cannot be undone."
        />
      )}
    </div>
  );
};
